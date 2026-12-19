package ma.parking;

import java.io.*;
import java.net.*;
import java.rmi.registry.*;
import java.util.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;

@SpringBootApplication
public class Main {
  static final Properties cfg = new Properties();

  static {
    File f = new File("parking.properties");
    if (f.exists())
      try (var in = new FileReader(f, java.nio.charset.StandardCharsets.UTF_8)) {
        cfg.load(in);
      } catch (IOException e) {
        throw new UncheckedIOException(e);
      }
  }

  static int num(String key, int fallback) {
    return Integer.parseInt(cfg.getProperty(key, "" + fallback));
  }

  static String host() {
    return cfg.getProperty("host", "127.0.0.1");
  }

  @Bean
  Store store(JdbcTemplate sql, TransactionTemplate tx) {
    return new Store(sql, tx);
  }

  @Bean(destroyMethod = "close")
  Gateway gateway(Store store) throws Exception {
    return new Gateway(store);
  }

  public static void main(String[] args) throws Exception {
    String mode = args.length == 0 ? "demo" : args[0];
    switch (mode) {
      case "agent" -> new Agent(args[1], args[2], Integer.parseInt(args[3])).start();
      case "rmi" -> {
        Directory remote =
            (Directory) LocateRegistry.getRegistry(host(), num("rmi", 1099)).lookup("Parking");
        System.out.println(remote.summary());
      }
      case "server", "demo" -> {
        var context = SpringApplication.run(Main.class, args);
        if (mode.equals("demo")) {
          for (String row :
              cfg.getProperty("sites", "P01,Casablanca,24;P02,Rabat,18;P03,Marrakech,30")
                  .split(";")) {
            String[] p = row.split(",");
            new Agent(p[0], p[1], Integer.parseInt(p[2])).start();
          }
        }
      }
      default ->
          throw new IllegalArgumentException("demo | server | agent ID Ville capacité | rmi");
    }
  }
}
