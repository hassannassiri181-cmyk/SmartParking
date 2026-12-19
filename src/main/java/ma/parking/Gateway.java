package ma.parking;

import static ma.parking.Main.*;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.rmi.registry.*;
import java.rmi.server.*;
import java.util.concurrent.*;

class Gateway implements AutoCloseable {
  final Store store;
  final ServerSocket tcp;
  final DatagramSocket udp;
  final ExecutorService workers = Executors.newFixedThreadPool(8);
  final ScheduledExecutorService timers = Executors.newScheduledThreadPool(3);
  final Registry registry;
  final Directory directory;

  static class Local implements RMIServerSocketFactory {
    public ServerSocket createServerSocket(int port) throws IOException {
      return new ServerSocket(port, 50, InetAddress.getByName("127.0.0.1"));
    }
  }

  Gateway(Store store) throws Exception {
    this.store = store;
    InetAddress bind = InetAddress.getByName(cfg.getProperty("bind", "127.0.0.1"));
    tcp = new ServerSocket(num("tcp", 9101), 50, bind);
    udp = new DatagramSocket(num("udp", 9100), bind);
    System.setProperty("java.rmi.server.hostname", "127.0.0.1");
    var local = new Local();
    registry = LocateRegistry.createRegistry(num("rmi", 1099), null, local);
    directory = store::summary;
    registry.rebind(
        "Parking",
        UnicastRemoteObject.exportObject(directory, num("rmiService", 1100), null, local));
    timers.execute(this::listen);
    timers.execute(this::receive);
    timers.scheduleWithFixedDelay(
        () -> store.expire(System.currentTimeMillis()), 1, 1, TimeUnit.SECONDS);
  }

  void listen() {
    while (!tcp.isClosed())
      try {
        Socket s = tcp.accept();
        workers.submit(() -> handle(s));
      } catch (IOException e) {
        if (!tcp.isClosed()) System.err.println(e);
      }
  }

  void handle(Socket s) {
    try (s) {
      s.setSoTimeout(3000);
      var reader =
          new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
      String[] p = reader.readLine().split("\\|");
      String result = store.tcp(p[0], p[1], Integer.parseInt(p[2]), p[3], Integer.parseInt(p[4]));
      new PrintWriter(s.getOutputStream(), true).println(result);
    } catch (Exception e) {
      System.err.println("TCP refusé : " + e);
    }
  }

  void receive() {
    while (!udp.isClosed())
      try {
        var packet = new DatagramPacket(new byte[1024], 1024);
        udp.receive(packet);
        String[] p =
            new String(packet.getData(), 0, packet.getLength(), StandardCharsets.UTF_8)
                .split("\\|");
        store.udp(p[0], p[1], Integer.parseInt(p[2]), p[3], Integer.parseInt(p[4]));
      } catch (Exception e) {
        if (!udp.isClosed()) System.err.println("UDP refusé : " + e);
      }
  }

  public void close() throws Exception {
    tcp.close();
    udp.close();
    workers.shutdownNow();
    timers.shutdownNow();
    UnicastRemoteObject.unexportObject(directory, true);
    UnicastRemoteObject.unexportObject(registry, true);
  }
}
