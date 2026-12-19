package ma.parking;

import jakarta.servlet.http.HttpSession;
import java.time.Instant;
import java.util.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class Api {
  final Store store;

  Api(Store store) {
    this.store = store;
  }

  record Login(String user, String password) {}

  record Request(String site, int spot, String op) {}

  String user(HttpSession session) {
    String user = (String) session.getAttribute("user");
    if (user == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    return user;
  }

  @PostMapping("/login")
  void login(@RequestBody Login l, jakarta.servlet.http.HttpServletRequest req) {
    if (l.user == null
        || !Set.of("admin", "hassan", "sara").contains(l.user)
        || !Objects.equals(
            l.password,
            System.getenv()
                .getOrDefault("PARK_" + l.user.toUpperCase(Locale.ROOT), l.user + "2026")))
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    req.getSession().invalidate();
    req.getSession(true).setAttribute("user", l.user);
  }

  @PostMapping("/logout")
  void logout(HttpSession session) {
    session.invalidate();
  }

  @GetMapping("/state")
  Store.Snapshot state(HttpSession session) {
    return store.snapshot(user(session));
  }

  @PostMapping("/booking")
  void booking(HttpSession session, @RequestBody Request b) {
    store.action(user(session), b.site, b.spot, b.op);
  }

  @PostMapping("/threshold")
  void threshold(HttpSession session, @RequestBody int value) {
    if (!user(session).equals("admin")) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    store.threshold(value);
  }

  @GetMapping(value = "/history.csv", produces = "text/csv;charset=UTF-8")
  ResponseEntity<String> csv(HttpSession session) {
    if (!user(session).equals("admin")) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    var out = new StringBuilder("\uFEFFDate UTC;Parking;Événement\r\n");
    for (var e : store.history(0))
      out.append(Instant.ofEpochMilli(e.time()))
          .append(";")
          .append(e.site())
          .append(";")
          .append(e.message())
          .append("\r\n");
    return ResponseEntity.ok()
        .header("Content-Disposition", "attachment; filename=parking.csv")
        .body(out.toString());
  }
}
