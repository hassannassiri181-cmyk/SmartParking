import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  SquareParking,
  LayoutGrid,
  CalendarDays,
  Activity,
  LogOut,
  Search,
  MapPin,
  ArrowRight,
  Download,
  CarFront,
  Radio,
  TriangleAlert,
  Settings2,
  UserRound,
  Check,
} from "lucide-react";
import "./style.css";
type Site = {
  id: string;
  city: string;
  online: boolean;
  last: number;
  udp: number;
  spots: string[];
  free: number;
  occupied: number;
  reserved: number;
  rate: number;
  alert: boolean;
};
type Booking = {
  site: string;
  spot: number;
  owner: string;
  phase: string;
  started: number;
};
type Data = {
  user: string;
  sites: Site[];
  bookings: Booking[];
  threshold: number;
  events: { time: number; site: string; message: string }[];
};
const pages = ["Vue d’ensemble", "Réservations", "Journal"];
const icons = [LayoutGrid, CalendarDays, Activity];
const time = (t: number) => (t ? new Date(t).toLocaleTimeString("fr-FR") : "—");
const pad = (i: number) => String(i + 1).padStart(2, "0");
const brand = (
  <h2 className="brand">
    <SquareParking size={32} />
    SmartParking
  </h2>
);
function App() {
  const [data, set] = useState<Data>(),
    [page, go] = useState(0),
    [query, search] = useState(""),
    [filter, choose] = useState("all"),
    [selected, select] = useState(""),
    [message, tell] = useState(""),
    [pick, prompt] = useState<{ site: string; spot: number }>(),
    [loading, load] = useState(true);
  async function api(path: string, body?: unknown) {
    const r = await fetch(
      "/api/" + path,
      body === undefined
        ? {}
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          },
    );
    if (r.status === 401) {
      set(undefined);
      prompt(undefined);
      if (path === "state") return;
    }
    if (!r.ok)
      throw Error(
        r.status === 409
          ? "La place a changé ou le parking est hors ligne."
          : r.status === 401
            ? "Identifiants incorrects."
            : "Opération refusée.",
      );
    if (path === "state") set(await r.json());
  }
  async function refresh() {
    try {
      await api("state");
    } catch {
      tell("Serveur inaccessible. Données à vérifier.");
    } finally {
      load(false);
    }
  }
  useEffect(() => {
    refresh();
    let t = setInterval(refresh, 2000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    let t = setTimeout(() => tell(""), 4200);
    return () => clearTimeout(t);
  }, [message]);
  async function post(path: string, body: unknown, ok = "") {
    try {
      await api(path, body);
      tell(ok);
      if (path === "logout") {
        set(undefined);
        go(0);
        prompt(undefined);
      }
    } catch (e) {
      tell((e as Error).message);
    }
    await refresh();
  }
  if (loading) return <main>Connexion au serveur…</main>;
  if (!data)
    return (
      <div className="login">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            post("login", Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          {brand}
          <h1>Connexion</h1>
          <p>Accédez aux parkings et à vos réservations.</p>
          <label>
            Identifiant
            <input
              required
              autoComplete="username"
              name="user"
              placeholder="Votre compte"
            />
          </label>
          <label>
            Mot de passe
            <input
              required
              autoComplete="current-password"
              type="password"
              name="password"
            />
          </label>
          <button className="primary">
            Se connecter <ArrowRight size={18} />
          </button>
          <strong>{message}</strong>
        </form>
      </div>
    );
  const { user, sites, bookings, events, threshold } = data,
    admin = user === "admin";
  const online = sites.filter((s) => s.online);
  const sum = (key: "free" | "occupied" | "reserved") =>
    online.reduce((a, s) => a + s[key], 0);
  const visible = sites.filter(
    (s) =>
      (s.id + " " + s.city).toLowerCase().includes(query.toLowerCase()) &&
      (filter === "all" ||
        (filter === "free" ? s.online && s.free > 0 : !s.online)),
  );
  const site = visible.find((s) => s.id === selected) ?? visible[0];
  function action(b: Booking, op: string) {
    post(
      "booking",
      { site: b.site, spot: b.spot, op },
      "Réservation mise à jour.",
    );
  }
  return (
    <>
      <aside>
        {brand}
        <small>ESPACE DE GESTION</small>
        {pages.map((p, i) => {
          const Icon = icons[i];
          return (
            <button
              key={p}
              onClick={() => go(i)}
              className={page === i ? "active" : ""}
            >
              <Icon size={18} />
              {p}
            </button>
          );
        })}
        <footer>
          <p>
            <UserRound size={17} />
            {user} · {admin ? "Admin" : "Utilisateur"}
          </p>
          <button onClick={() => post("logout", {})}>
            <LogOut size={17} />
            Déconnexion
          </button>
        </footer>
      </aside>
      <main>
        <header>
          <h1>{pages[page]}</h1>
          <span className="live">
            <Radio size={16} /> {online.length} / {sites.length} agents actifs
          </span>
        </header>
        {sites
          .filter((s) => !s.online || s.alert || !s.free)
          .map((s) => (
            <div className="warning" key={s.id}>
              <TriangleAlert size={17} />
              {s.city} ·{" "}
              {!s.online
                ? "Agent inactif"
                : !s.free
                  ? "Parking complet"
                  : "Seuil atteint · " + s.rate + " %"}
            </div>
          ))}
        {page === 0 && (
          <>
            <section className="metrics">
              {["Places libres", "Places occupées", "Réservées"].map((k, i) => (
                <article key={k}>
                  <span>{k}</span>
                  <b>{[sum("free"), sum("occupied"), sum("reserved")][i]}</b>
                  <i />
                </article>
              ))}
            </section>
            <div className="tools">
              <label>
                <Search size={18} />
                <input
                  value={query}
                  placeholder="Ville ou identifiant"
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <select
                aria-label="Filtrer"
                value={filter}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="all">Tous les parkings</option>
                <option value="free">Places disponibles</option>
                <option value="off">Hors ligne</option>
              </select>
            </div>
            <section className="grid">
              <div className="sites">
                {visible.map((s) => (
                  <button
                    className={site === s ? "chosen" : ""}
                    key={s.id}
                    onClick={() => select(s.id)}
                  >
                    <div>
                      <b>{s.city}</b>
                      <small>{s.id}</small>
                    </div>
                    <div>
                      {s.online
                        ? s.free + " libres sur " + s.spots.length
                        : "Hors ligne"}
                      <strong>{s.rate} %</strong>
                    </div>
                    <div className="bar">
                      <i style={{ width: s.rate + "%" }} />
                      <em
                        style={{
                          width: (s.reserved * 100) / s.spots.length + "%",
                        }}
                      />
                    </div>
                  </button>
                ))}
              </div>
              {site ? (
                <article className="map">
                  <header>
                    <h2>
                      <MapPin size={20} />
                      {site.city}
                    </h2>
                    <small>
                      {site.id} · UDP {time(site.udp)}
                    </small>
                  </header>
                  <p>
                    {site.online
                      ? "Sélectionnez une place libre pour la réserver."
                      : "Dernier état connu à " + time(site.last)}
                  </p>
                  <div className="legend">
                    <span>Libre</span>
                    <span>Occupée</span>
                    <span>Réservée</span>
                  </div>
                  <div className="plan">
                    {site.spots.map((v, i) => (
                      <button
                        key={i}
                        title={"Place " + pad(i)}
                        className={v}
                        disabled={!site.online || v !== "free"}
                        onClick={() => prompt({ site: site.id, spot: i })}
                      >
                        {v === "occupied" || v === "arrived" ? (
                          <CarFront size={20} />
                        ) : v === "reserved" ? (
                          <Check size={16} />
                        ) : null}
                        {pad(i)}
                      </button>
                    ))}
                  </div>
                </article>
              ) : (
                <article>Aucun parking correspondant.</article>
              )}
            </section>
            <p>
              Totaux des sites actifs · Le taux d’occupation exclut les
              réservations en attente.
            </p>
          </>
        )}
        {page === 1 && (
          <article>
            <h2>{admin ? "Toutes les réservations" : "Mes réservations"}</h2>
            {!bookings.length && <p>Aucune réservation en cours.</p>}
            {bookings.map((b) => (
              <div className="row" key={b.site + b.spot}>
                <div>
                  <b>
                    {b.site} · Place {pad(b.spot)}
                  </b>
                  <p>
                    {b.owner} · {new Date(b.started).toLocaleString("fr-FR")}
                  </p>
                </div>
                {b.phase === "reserved" ? (
                  <>
                    <button onClick={() => action(b, "cancel")}>Annuler</button>
                    <button
                      className="primary"
                      onClick={() => action(b, "arrive")}
                    >
                      Confirmer l’arrivée
                    </button>
                  </>
                ) : (
                  <button
                    className="primary"
                    onClick={() => action(b, "release")}
                  >
                    Libérer
                  </button>
                )}
              </div>
            ))}
          </article>
        )}
        {page === 2 && (
          <>
            {admin && (
              <form
                className="tools"
                onSubmit={(e) => {
                  e.preventDefault();
                  post(
                    "threshold",
                    Number(new FormData(e.currentTarget).get("value")),
                    "Seuil mis à jour.",
                  );
                }}
              >
                <label>
                  <Settings2 size={18} />
                  Seuil (%)
                  <input
                    key={threshold}
                    name="value"
                    type="number"
                    min="1"
                    max="100"
                    required
                    defaultValue={threshold}
                  />
                </label>
                <button className="primary">Appliquer</button>
                <a href="/api/history.csv">
                  <Download size={17} />
                  Exporter en CSV
                </a>
              </form>
            )}
            <article>
              <h2>Derniers événements</h2>
              {events.map((e, i) => (
                <div className="row" key={i}>
                  <small>{new Date(e.time).toLocaleString("fr-FR")}</small>
                  <b>{e.site}</b>
                  <span>{e.message}</span>
                </div>
              ))}
            </article>
          </>
        )}
      </main>
      {pick && (
        <div className="modal">
          <article>
            <h2>
              {pick.site} · Place {pad(pick.spot)}
            </h2>
            <p>Réserver cette place avec le compte {user} ?</p>
            <div className="tools">
              <button onClick={() => prompt(undefined)}>Retour</button>
              <button
                className="primary"
                onClick={() => {
                  post(
                    "booking",
                    { ...pick, op: "reserve" },
                    "Place réservée. Consultez Réservations.",
                  );
                  prompt(undefined);
                }}
              >
                Réserver
              </button>
            </div>
          </article>
        </div>
      )}
      {message && <div className="toast">{message}</div>}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
