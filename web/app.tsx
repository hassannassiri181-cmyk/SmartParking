import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Moon,
  Sun,
  Eye,
  EyeOff,
  ParkingSquare,
  ChevronRight,
  SlidersHorizontal,
  Clock3,
  X,
  LockKeyhole,
  Ticket,
  Zap,
  Map as MapIcon,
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
import { Scene } from "./scene";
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
  <div className="brand">
    <span>P</span>SmartParking
  </div>
);
function useOption(key: string, initial = false) {
  const [value, change] = useState(() =>
    localStorage.getItem("sp." + key) === null
      ? initial
      : localStorage.getItem("sp." + key) === "1",
  );
  return [
    value,
    () => {
      localStorage.setItem("sp." + key, value ? "0" : "1");
      change(!value);
    },
  ] as const;
}
function App() {
  const [dark, toggleDark] = useOption("dark"),
    [reduced, toggleReduce] = useOption(
      "reduced",
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [show, toggleShow] = useState(false),
    [onlyFree, toggleFree] = useState(false),
    [journalSite, filterJournal] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.dataset.motion = reduced ? "off" : "on";
  }, [dark, reduced]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") prompt(undefined);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const theme = (
    <button
      type="button"
      className="icon"
      title={dark ? "Mode clair" : "Mode sombre"}
      aria-label={dark ? "Mode clair" : "Mode sombre"}
      onClick={toggleDark}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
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
    if (busy) return;
    wait(true);
    try {
      await api(path, body);
      tell(ok);
      if (path === "logout") {
        set(undefined);
        go(0);
        search("");
        choose("all");
        select("");
        filterJournal("");
        toggleShow(false);
        toggleFree(false);
        prompt(undefined);
      }
    } catch (e) {
      tell((e as Error).message);
    }
    await refresh();
    wait(false);
  }
  if (loading) return <main>Connexion au serveur…</main>;
  if (!data)
    return (
      <div className="login">
        <section className="welcome">
          {brand}
          <div className="intro">
            <h1>
              Votre place,
              <br />
              en un instant.
            </h1>
            <p>
              Consultez les disponibilités en direct et réservez votre place
              avant de partir.
            </p>
          </div>
          <Scene />
        </section>
        <div className="entry">
          {theme}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              post("login", Object.fromEntries(new FormData(e.currentTarget)));
            }}
          >
            <div className="mark">
              <ParkingSquare size={32} />
            </div>
            <h1>Bienvenue</h1>
            <p>Connectez-vous à votre espace SmartParking.</p>
            <label>
              Identifiant
              <div className="field">
                <UserRound />
                <input
                  required
                  autoComplete="username"
                  name="user"
                  placeholder="Votre identifiant"
                />
              </div>
            </label>
            <label>
              Mot de passe
              <div className="field">
                <LockKeyhole />
                <input
                  required
                  autoComplete="current-password"
                  type={show ? "text" : "password"}
                  name="password"
                  placeholder="Votre mot de passe"
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={
                    show
                      ? "Masquer le mot de passe"
                      : "Afficher le mot de passe"
                  }
                  onClick={() => toggleShow(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            <button className="primary" disabled={busy}>
              Se connecter <ArrowRight />
            </button>
            <strong role="alert">{message}</strong>
          </form>
        </div>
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
  const capacity = online.reduce((n, s) => n + s.spots.length, 0);
  const alerts = sites.filter((s) => !s.online || s.alert || !s.free);
  const nav = (i: number) => {
    go(i);
    window.scrollTo(0, 0);
  };
  const selectedSite = sites.find((s) => s.id === pick?.site);
  const canBook =
    pick && selectedSite?.online && selectedSite.spots[pick.spot] === "free";
  return (
    <>
      <aside>
        <div className="navwrap">
          <button className="home" aria-label="Accueil" onClick={() => nav(0)}>
            {brand}
          </button>
          <nav>
            {pages.map((p, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={p}
                  className={page === i ? "active" : ""}
                  onClick={() => nav(i)}
                >
                  <Icon />
                  <span>{p}</span>
                  {i === 1 && bookings.length > 0 && <em>{bookings.length}</em>}
                </button>
              );
            })}
          </nav>
          <div className="prefs">
            {theme}
            <button
              className={"icon " + (page === 3 ? "active" : "")}
              title="Préférences"
              aria-label="Préférences"
              onClick={() => nav(3)}
            >
              <Settings2 />
            </button>
            <button className="account" onClick={() => nav(3)}>
              <span className="avatar">{user[0].toUpperCase()}</span>
              <b>{user}</b>
            </button>
            <button
              className="icon"
              aria-label="Déconnexion"
              title="Déconnexion"
              onClick={() => post("logout", {})}
            >
              <LogOut />
            </button>
          </div>
        </div>
      </aside>
      <main key={page}>
        {page === 0 ? (
          <section className="hero">
            <Scene />
            <div className="copy">
              <div className="live">
                <i />
                {online.length} / {sites.length} agents actifs
              </div>
              <h1>Vue d’ensemble</h1>
              <div className="metrics">
                {["Places libres", "Occupées", "Réservées"].map((label, i) => (
                  <div key={label}>
                    <span>{label}</span>
                    <b>
                      {[sum("free"), sum("occupied"), sum("reserved")][i]}
                      {!i && <small> / {capacity}</small>}
                    </b>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : (
          <header className="title">
            <h1>{pages[page] ?? "Préférences"}</h1>
            <span className="tag">
              <Radio />
              {online.length} sites actifs
            </span>
          </header>
        )}
        {alerts.map((s) => (
          <div className="warning" key={s.id}>
            <TriangleAlert />
            {s.city} ·{" "}
            {!s.online
              ? "Agent inactif"
              : !s.free
                ? "Parking complet"
                : "Seuil atteint · " + s.rate + " %"}
          </div>
        ))}
        {page === 0 && (
          <section className="grid">
            <section className="locations">
              <header>
                <h2>
                  Parkings <small>{visible.length}</small>
                </h2>
                <SlidersHorizontal />
              </header>
              <div className="field">
                <Search />
                <input
                  type="search"
                  aria-label="Rechercher"
                  placeholder="Ville ou identifiant"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </div>
              <div className="filters">
                {["Tous", "Disponibles", "Hors ligne"].map((f, i) => {
                  let id = ["all", "free", "off"][i];
                  return (
                    <button
                      key={id}
                      aria-pressed={id === filter}
                      onClick={() => choose(id)}
                    >
                      {f}
                    </button>
                  );
                })}
              </div>
              <div className="sites">
                {visible.map((s, i) => (
                  <button
                    className={site === s ? "chosen" : ""}
                    key={s.id}
                    onClick={() => select(s.id)}
                  >
                    <header>
                      <span className={"pin c" + (sites.indexOf(s) % 3)}>
                        <MapPin />
                      </span>
                      <div>
                        <b>{s.city}</b>
                        <small>{s.id}</small>
                      </div>
                      <ChevronRight />
                    </header>
                    <div className="bar">
                      <i style={{ width: s.rate + "%" }} />
                      <em
                        style={{
                          width: (s.reserved * 100) / s.spots.length + "%",
                        }}
                      />
                    </div>
                    <header>
                      <span>
                        {s.online
                          ? s.free + " libres sur " + s.spots.length
                          : "Hors ligne"}
                      </span>
                      <span title="Occupation physique">{s.rate} %</span>
                    </header>
                  </button>
                ))}
              </div>
              {!visible.length && (
                <button
                  className="soft"
                  onClick={() => {
                    search("");
                    choose("all");
                  }}
                >
                  Réinitialiser les filtres
                </button>
              )}
            </section>
            {site ? (
              <article className="map" key={site.id}>
                <header>
                  <div>
                    <h2>
                      {site.city} <small>{site.id}</small>
                    </h2>
                    <p className="last">
                      <Clock3 />
                      {site.online
                        ? "Dernier signal UDP " + time(site.udp)
                        : "Hors ligne depuis le dernier signal à " +
                          time(site.last)}
                    </p>
                  </div>
                  <button
                    className="primary"
                    disabled={!site.online || !site.free}
                    onClick={() =>
                      prompt({
                        site: site.id,
                        spot: site.spots.indexOf("free"),
                      })
                    }
                  >
                    <Zap />
                    Première place libre
                  </button>
                </header>
                <div className="legend">
                  <span>Libre ({site.free})</span>
                  <span>Occupée ({site.occupied})</span>
                  <span>Réservée ({site.reserved})</span>
                  <button
                    className={"icon " + (onlyFree ? "active" : "")}
                    aria-pressed={onlyFree}
                    title="Afficher uniquement les places libres"
                    aria-label="Afficher uniquement les places libres"
                    onClick={() => toggleFree(!onlyFree)}
                  >
                    <SlidersHorizontal />
                  </button>
                </div>
                <div className={"plan " + (onlyFree ? "only" : "")}>
                  {site.spots.map((v, i) => (
                    <React.Fragment key={i}>
                      {!onlyFree && i > 0 && i % 12 === 0 && (
                        <div className="lane">
                          <ArrowRight />
                        </div>
                      )}
                      {(!onlyFree || v === "free") && (
                        <button
                          className={v}
                          disabled={!site.online || v !== "free"}
                          title={"Place " + pad(i)}
                          aria-label={
                            "Place " +
                            pad(i) +
                            (v === "free"
                              ? " libre"
                              : v === "reserved"
                                ? " réservée"
                                : " occupée")
                          }
                          onClick={() => prompt({ site: site.id, spot: i })}
                        >
                          {v === "free" ? null : v === "reserved" ? (
                            <Ticket />
                          ) : (
                            <CarFront />
                          )}
                          {pad(i)}
                        </button>
                      )}
                    </React.Fragment>
                  ))}
                </div>
                <p className="hint">
                  {!site.online
                    ? "Réservations suspendues."
                    : !site.free
                      ? "Aucune place disponible."
                      : onlyFree
                        ? "Seules les places libres sont affichées."
                        : "Sélectionnez une place libre pour la réserver."}
                </p>
              </article>
            ) : (
              <article className="empty">
                <MapIcon />
                <h2>Aucun parking trouvé</h2>
                <p>Essayez une autre ville ou modifiez le filtre.</p>
              </article>
            )}
          </section>
        )}
        {page === 1 && (
          <article>
            <header>
              <h2>{admin ? "Toutes les réservations" : "Mes réservations"}</h2>
              <button className="soft" onClick={() => nav(0)}>
                Trouver une place <ArrowRight />
              </button>
            </header>
            {!bookings.length && (
              <div className="empty">
                <CalendarDays />
                <h2>Aucune réservation en cours</h2>
                <p>Choisissez une place depuis la vue d’ensemble.</p>
              </div>
            )}
            {bookings.map((b) => (
              <div className="row" key={b.site + ":" + b.spot}>
                <span className="pin">
                  <Ticket />
                </span>
                <div>
                  <b>
                    {sites.find((s) => s.id === b.site)?.city ?? b.site} · Place{" "}
                    {pad(b.spot)}
                  </b>
                  <p>
                    {b.site} · {b.owner} ·{" "}
                    {new Date(b.started).toLocaleString("fr-FR")}
                  </p>
                </div>
                <small>
                  {b.phase === "reserved" ? "Réservée" : "Sur place"}
                </small>
                {b.phase === "reserved" ? (
                  <>
                    <button disabled={busy} onClick={() => action(b, "cancel")}>
                      Annuler
                    </button>
                    <button
                      disabled={busy}
                      className="primary"
                      onClick={() => action(b, "arrive")}
                    >
                      Confirmer l’arrivée
                    </button>
                  </>
                ) : (
                  <button
                    disabled={busy}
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
                  Seuil d’alerte (%){" "}
                  <input
                    type="number"
                    key={threshold}
                    name="value"
                    min="1"
                    max="100"
                    required
                    defaultValue={threshold}
                  />
                </label>
                <button className="primary">Appliquer</button>
                <a className="soft" href="/api/history.csv">
                  <Download />
                  Exporter en CSV
                </a>
              </form>
            )}
            <article>
              <header>
                <h2>Derniers événements</h2>
                <select
                  aria-label="Filtrer le journal"
                  value={journalSite}
                  onChange={(e) => filterJournal(e.target.value)}
                >
                  <option value="">Tous les sites</option>
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.city}
                    </option>
                  ))}
                </select>
              </header>
              {!events.some((e) => !journalSite || e.site === journalSite) && (
                <p>Aucun événement récent pour cette sélection.</p>
              )}
              {events
                .filter((e) => !journalSite || e.site === journalSite)
                .map((e, i) => (
                  <div className="row event" key={i}>
                    <small>{e.site}</small>
                    <b>{e.message}</b>
                    <span>{new Date(e.time).toLocaleString("fr-FR")}</span>
                  </div>
                ))}
            </article>
          </>
        )}
        {page === 3 && (
          <article className="options">
            <h2>
              {user} · {admin ? "Administrateur" : "Utilisateur"}
            </h2>
            <p>Ces préférences sont enregistrées dans ce navigateur.</p>
            <div className="row">
              <Moon />
              <b>Mode sombre</b>
              <button className="soft" aria-pressed={dark} onClick={toggleDark}>
                {dark ? "Activé" : "Désactivé"}
              </button>
            </div>
            <div className="row">
              <Activity />
              <b>Réduire les animations</b>
              <button
                aria-pressed={reduced}
                className="soft"
                onClick={toggleReduce}
              >
                {reduced ? "Activé" : "Désactivé"}
              </button>
            </div>
            <div className="row">
              <LogOut />
              <button onClick={() => post("logout", {})}>Déconnexion</button>
            </div>
          </article>
        )}
      </main>
      {pick && (
        <dialog
          className="modal"
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => prompt(undefined)}
          onClick={(e) => {
            if (e.target === e.currentTarget) prompt(undefined);
          }}
        >
          <article>
            <header>
              <span className="pin">
                <Ticket />
              </span>
              <button
                aria-label="Fermer"
                className="icon"
                onClick={() => prompt(undefined)}
              >
                <X />
              </button>
            </header>
            <h2>
              {selectedSite?.city ?? pick.site} · Place {pad(pick.spot)}
            </h2>
            <p>
              {canBook
                ? "Confirmer la réservation avec le compte " + user + " ?"
                : "Cette place n’est plus disponible."}
            </p>
            <header>
              <button className="soft" onClick={() => prompt(undefined)}>
                Retour
              </button>
              <button
                className="primary"
                disabled={!canBook || busy}
                onClick={() => {
                  post(
                    "booking",
                    { ...pick, op: "reserve" },
                    "Place réservée. Consultez Réservations.",
                  );
                  prompt(undefined);
                }}
              >
                <Check />
                Réserver
              </button>
            </header>
          </article>
        </dialog>
      )}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
