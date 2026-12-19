package ma.parking;

import static org.junit.jupiter.api.Assertions.*;

import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.*;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

class StoreTest {
  Store s;

  @BeforeEach
  void init() {
    var ds =
        new DriverManagerDataSource(
            "jdbc:h2:mem:" + UUID.randomUUID() + ";MODE=MySQL;DB_CLOSE_DELAY=-1", "sa", "");
    new ResourceDatabasePopulator(new ClassPathResource("schema.sql")).execute(ds);
    s =
        new Store(
            new JdbcTemplate(ds), new TransactionTemplate(new DataSourceTransactionManager(ds)));
    s.tcp("T", "Rabat", 2, "OUT", 0);
  }

  @Test
  void parallel() throws Exception {
    var pool = Executors.newFixedThreadPool(24);
    var barrier = new CyclicBarrier(24);
    List<Future<Integer>> results = new ArrayList<>();
    try {
      for (int i = 0; i < 24; i++) {
        String who = "u" + i;
        results.add(
            pool.submit(
                () -> {
                  barrier.await(10, TimeUnit.SECONDS);
                  try {
                    s.action(who, "T", 0, "reserve");
                    return 1;
                  } catch (ResponseStatusException e) {
                    assertEquals(409, e.getStatusCode().value());
                    return 0;
                  }
                }));
      }
      int wins = 0;
      for (var f : results) wins += f.get();
      assertEquals(1, wins);
      assertEquals(1, s.db.queryForObject("select count(*) from bookings", Integer.class));
    } finally {
      pool.shutdownNow();
    }
  }

  @Test
  void expiry() {
    s.expire(System.currentTimeMillis() + s.timeout + 1);
    assertFalse(s.snapshot("admin").sites().get(0).online());
    assertThrows(ResponseStatusException.class, () -> s.action("a", "T", 0, "reserve"));
    s.udp("T", "Rabat", 2, "00", 2);
    assertTrue(s.snapshot("admin").sites().get(0).online());
  }

  @Test
  void transitions() {
    s.action("a", "T", 0, "reserve");
    assertThrows(ResponseStatusException.class, () -> s.action("b", "T", 0, "cancel"));
    s.tcp("T", "Rabat", 2, "IN", 0);
    s.udp("T", "Rabat", 2, "11", 0);
    assertEquals(1, s.snapshot("a").sites().get(0).reserved());
    s.action("a", "T", 0, "arrive");
    assertEquals(1, s.snapshot("a").sites().get(0).occupied());
    s.action("a", "T", 0, "release");
    assertEquals(2, s.snapshot("a").sites().get(0).free());
  }

  @Test
  void persistence() {
    s.action("a", "T", 0, "reserve");
    Store other = new Store(s.db, s.tx);
    assertEquals(1, other.snapshot("a").bookings().size());
    other.action("a", "T", 0, "cancel");
    assertTrue(other.snapshot("a").bookings().isEmpty());
  }

  @Test
  void alerts() {
    s.threshold(50);
    s.tcp("T", "Rabat", 2, "IN", 0);
    s.tcp("T", "Rabat", 2, "IN", 1);
    assertTrue(s.history(0).stream().anyMatch(e -> e.message().contains("complet")));
    assertEquals(
        1, s.history(0).stream().filter(e -> e.message().startsWith("Seuil atteint")).count());
  }
}
