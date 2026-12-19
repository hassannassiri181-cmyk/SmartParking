package ma.parking;

import static ma.parking.Main.*;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

/** Les capteurs ne changent qu'après accord du serveur sur la place. */
class Agent {
  final String id, city;
  final int n;
  volatile String sensors;
  final ScheduledExecutorService jobs = Executors.newScheduledThreadPool(2);

  Agent(String id, String city, int n) {
    if (!id.matches("[A-Z0-9_]{1,32}") || !city.matches("[\\p{L} 0-9-]{1,45}") || n < 1 || n > 500)
      throw new IllegalArgumentException("Identifiant, ville ou capacité invalide");
    this.id = id;
    this.city = city;
    this.n = n;
    sensors = "0".repeat(n);
  }

  void start() {
    jobs.scheduleWithFixedDelay(
        this::simulate, 0, num("simulationMs", 3500), TimeUnit.MILLISECONDS);
    jobs.scheduleWithFixedDelay(
        this::publish, 150, num("heartbeatMs", 1000), TimeUnit.MILLISECONDS);
  }

  String prefix() {
    return id + "|" + city + "|" + n + "|";
  }

  boolean initialized;

  void simulate() {
    try (Socket s = new Socket()) {
      s.connect(new InetSocketAddress(host(), num("tcp", 9101)), 1500);
      s.setSoTimeout(2500);
      int spot = ThreadLocalRandom.current().nextInt(n);
      String event = initialized ? (sensors.charAt(spot) == '1' ? "OUT" : "IN") : "HELLO";
      if (event.equals("IN") && sensors.indexOf('0') == sensors.lastIndexOf('0')) event = "LAST_IN";
      new PrintWriter(s.getOutputStream(), true, StandardCharsets.UTF_8)
          .println(prefix() + event + "|" + spot);
      String state = new BufferedReader(new InputStreamReader(s.getInputStream())).readLine();
      if (state != null && state.length() == n && state.matches("[01]+")) {
        sensors = state;
        initialized = true;
      }
    } catch (IOException e) {
      System.err.println(id + " TCP " + e.getMessage());
    }
  }

  void publish() {
    try (DatagramSocket d = new DatagramSocket()) {
      String snapshot = sensors;
      long free = snapshot.chars().filter(c -> c == '0').count();
      byte[] b = (prefix() + snapshot + "|" + free).getBytes(StandardCharsets.UTF_8);
      d.send(new DatagramPacket(b, b.length, InetAddress.getByName(host()), num("udp", 9100)));
    } catch (IOException e) {
      System.err.println(id + " UDP " + e.getMessage());
    }
  }
}
