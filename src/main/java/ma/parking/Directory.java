package ma.parking;

public interface Directory extends java.rmi.Remote {
  String summary() throws java.rmi.RemoteException;
}
