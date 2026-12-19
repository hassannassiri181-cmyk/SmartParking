package ma.parking;

import static ma.parking.Main.*;

import java.util.*;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

/** Un seul moniteur ordonne les entrées TCP, l'expiration et les opérations REST. */
class Store {
  record Booking(String site, int spot, String owner, String phase, long started) {}

  record Event(long time, String site, String message) {}

  record View(
      String id,
      String city,
      boolean online,
      long last,
      long udp,
      int reportedFree,
      List<String> spots,
      int free,
      int occupied,
      int reserved,
      int rate,
      boolean alert) {}

  record Snapshot(
      String user, int threshold, List<View> sites, List<Booking> bookings, List<Event> events) {}

  static class Site {
    final String id, city;
    final boolean[] cars;
    long last, udp, lastTcp;
    int reportedFree = -1;
    boolean online, high, full;

    Site(String id, String city, int n) {
      this.id = id;
      this.city = city;
      cars = new boolean[n];
    }
  }

  final Map<String, Site> sites = new TreeMap<>();
  final Map<String, Booking> active = new LinkedHashMap<>();
  final JdbcTemplate db;
  final TransactionTemplate tx;
  int threshold = num("threshold", 80);
  long timeout = num("timeoutMs", 6500);

  Store(JdbcTemplate db, TransactionTemplate tx) {
    this.db = db;
    this.tx = tx;
    db.query(
        "SELECT * FROM bookings",
        r -> {
          Booking b =
              new Booking(
                  r.getString("site"),
                  r.getInt("spot"),
                  r.getString("owner_name"),
                  r.getString("phase"),
                  r.getLong("started"));
          active.put(key(b.site, b.spot), b);
        });
  }

  static String key(String id, int i) {
    return id + ":" + i;
  }

  void log(String site, String msg) {
    db.update(
        "INSERT INTO journal(instant_ms,site,details) VALUES(?,?,?)",
        System.currentTimeMillis(),
        site,
        msg);
  }

  List<Event> history(int limit) {
    return db.query(
        "SELECT * FROM journal ORDER BY id DESC" + (limit > 0 ? " LIMIT " + limit : ""),
        (r, i) -> new Event(r.getLong("instant_ms"), r.getString("site"), r.getString("details")));
  }

  private Site touch(String id, String city, int n) {
    if (!id.matches("[A-Z0-9_]{1,32}") || !city.matches("[\\p{L} 0-9-]{1,45}") || n < 1 || n > 500)
      throw new IllegalArgumentException();
    Site s = sites.computeIfAbsent(id, k -> new Site(k, city, n));
    if (n != s.cars.length || !city.equals(s.city))
      throw new IllegalArgumentException("ID déjà utilisé");
    if (!s.online) log(id, s.last == 0 ? "Agent connecté" : "Agent rétabli");
    s.online = true;
    s.last = System.currentTimeMillis();
    return s;
  }

  synchronized void udp(String id, String city, int n, String bits, int free) {
    if (bits.length() != n
        || !bits.matches("[01]+")
        || free != bits.chars().filter(c -> c == '0').count()) throw new IllegalArgumentException();
    Site s = touch(id, city, n);
    // Un datagramme retardé ne doit jamais écraser une réservation ou un événement TCP.
    s.udp = s.last;
    s.reportedFree = free;
  }

  synchronized String tcp(String id, String city, int n, String event, int i) {
    if (i < 0 || i >= n || !Set.of("HELLO", "IN", "OUT", "LAST_IN").contains(event))
      throw new IllegalArgumentException();
    boolean first = !sites.containsKey(id) || sites.get(id).lastTcp == 0;
    Site s = touch(id, city, n);
    if (first && event.equals("HELLO")) {
      for (int j = 0; j < n; j++)
        s.cars[j] = Math.floorMod(j * 7 + id.hashCode(), 11) < 5 && !active.containsKey(key(id, j));
      log(id, "Simulation initialisée");
    }
    s.lastTcp = s.last;
    if (!event.equals("HELLO") && !active.containsKey(key(id, i))) {
      boolean next = event.endsWith("IN");
      if (s.cars[i] != next) {
        s.cars[i] = next;
        log(id, (next ? "Entrée" : "Sortie") + " · place " + (i + 1));
      }
    }
    check(s);
    StringBuilder bits = new StringBuilder();
    for (boolean car : s.cars) bits.append(car ? '1' : '0');
    return bits.toString();
  }

  synchronized void expire(long now) {
    for (Site s : sites.values())
      if (s.online && now - s.last > timeout) {
        s.online = false;
        log(s.id, "Agent inactif");
      }
  }

  View view(Site s) {
    List<String> spots = new ArrayList<>();
    int occupied = 0, reserved = 0;
    for (int i = 0; i < s.cars.length; i++) {
      Booking b = active.get(key(s.id, i));
      String status = b != null ? b.phase : s.cars[i] ? "occupied" : "free";
      spots.add(status);
      if (status.equals("reserved")) reserved++;
      else if (!status.equals("free")) occupied++;
    }
    int free = spots.size() - occupied - reserved;
    int rate = 100 * occupied / spots.size();
    return new View(
        s.id,
        s.city,
        s.online,
        s.last,
        s.udp,
        s.reportedFree,
        spots,
        free,
        occupied,
        reserved,
        rate,
        rate >= threshold);
  }

  void check(Site s) {
    View v = view(s);
    if (v.alert && !s.high) log(s.id, "Seuil atteint · " + v.rate + " %");
    if (v.free == 0 && !s.full) log(s.id, "Parking complet");
    if (v.free > 0 && s.full) log(s.id, "Place disponible");
    s.high = v.alert;
    s.full = v.free == 0;
  }

  synchronized void threshold(int value) {
    if (value < 1 || value > 100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    threshold = value;
    log("SYS", "Seuil réglé à " + value + " %");
    sites.values().forEach(this::check);
  }

  synchronized Snapshot snapshot(String user) {
    expire(System.currentTimeMillis());
    return new Snapshot(
        user,
        threshold,
        sites.values().stream().map(this::view).toList(),
        active.values().stream().filter(b -> user.equals("admin") || user.equals(b.owner)).toList(),
        history(60));
  }

  synchronized String summary() {
    expire(System.currentTimeMillis());
    return sites.values().stream()
        .map(this::view)
        .map(
            v ->
                v.id
                    + " "
                    + v.city
                    + " : "
                    + (v.online ? v.free + "/" + v.spots.size() + " disponibles" : "hors ligne"))
        .collect(Collectors.joining("\n"));
  }

  synchronized void action(String user, String site, int spot, String op) {
    expire(System.currentTimeMillis());
    Site s = sites.get(site);
    String k = key(site, spot);
    Booking old = active.get(k);
    if (old != null && !old.owner.equals(user) && !user.equals("admin") && !op.equals("reserve"))
      throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    boolean cancel = op.equals("cancel") && old != null && old.phase.equals("reserved");
    if (!cancel && (s == null || !s.online || spot < 0 || spot >= s.cars.length)) throw conflict();
    Booking next;
    String label;
    if (op.equals("reserve") && old == null && !s.cars[spot]) {
      next = new Booking(site, spot, user, "reserved", System.currentTimeMillis());
      label = "Réservation";
    } else if (cancel) {
      next = null;
      label = "Annulation";
    } else if (op.equals("arrive") && old != null && old.phase.equals("reserved")) {
      next = new Booking(site, spot, old.owner, "arrived", old.started);
      label = "Arrivée";
    } else if (op.equals("release") && old != null && old.phase.equals("arrived")) {
      next = null;
      label = "Libération";
    } else throw conflict();
    tx.executeWithoutResult(
        status -> {
          if (old != null) db.update("DELETE FROM bookings WHERE site=? AND spot=?", site, spot);
          if (next != null)
            db.update(
                "INSERT INTO bookings VALUES(?,?,?,?,?)",
                site,
                spot,
                next.owner,
                next.phase,
                next.started);
          log(site, label + " · place " + (spot + 1));
        });
    if (next == null) active.remove(k);
    else active.put(k, next);
    if (s != null) check(s);
  }

  ResponseStatusException conflict() {
    return new ResponseStatusException(HttpStatus.CONFLICT);
  }
}
