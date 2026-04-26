import { db, auth, provider } from "./firebase-config.js";
import { collection, doc, setDoc, getDocs } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";
import { signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-auth.js";

const USER_KEY = "brouwer_user";
const LAST_SYNC_KEY = "laatste_sync";
const SYNC_SNAPSHOT_KEY = "laatste_sync_snapshot";

const PREFIX_COLLECTIONS = [
  { prefix: "werkorder_", collectie: "werkorders" },
  { prefix: "klant_", collectie: "klanten" },
  { prefix: "meetbon_", collectie: "meetbonnen" },
  { prefix: "bonnetje_", collectie: "bonnetjes" }
];

const COLLECTIES = PREFIX_COLLECTIONS.map((item) => item.collectie);

export async function login() {
  const result = await signInWithPopup(auth, provider);
  const gebruiker = {
    naam: result.user.displayName || "",
    email: result.user.email || ""
  };

  localStorage.setItem(USER_KEY, JSON.stringify(gebruiker));
  updateSyncBalk();
  return gebruiker;
}

export async function logout() {
  await signOut(auth);
  localStorage.removeItem(USER_KEY);
  updateSyncBalk();
}

export async function syncNaarCloud() {
  if (!getGebruiker()) throw new Error("Log eerst in voordat je synchroniseert.");

  const timestamp = new Date().toISOString();
  const items = getSyncbareItems();

  await Promise.all(items.map(({ key, collectie, waarde }) => {
    const ref = doc(collection(db, collectie), key);
    return setDoc(ref, {
      key,
      waarde,
      data: parseWaarde(waarde),
      gesynchroniseerd_op: timestamp
    }, { merge: true });
  }));

  localStorage.setItem(LAST_SYNC_KEY, timestamp);
  localStorage.setItem(SYNC_SNAPSHOT_KEY, createSyncSnapshot());
  updateSyncBalk();
  toonMelding(`Sync klaar: ${items.length} items gesynchroniseerd.`);

  return { aantal: items.length, laatsteSync: timestamp };
}

export async function herstelVanCloud() {
  if (!getGebruiker()) throw new Error("Log eerst in voordat je herstelt.");

  for (const collectie of COLLECTIES) {
    const snapshot = await getDocs(collection(db, collectie));

    snapshot.forEach((documentSnapshot) => {
      const cloudData = documentSnapshot.data();
      const key = cloudData.key || documentSnapshot.id;
      const waarde = typeof cloudData.waarde === "string"
        ? cloudData.waarde
        : JSON.stringify(cloudData.data ?? "");

      localStorage.setItem(key, waarde);
    });
  }

  const timestamp = new Date().toISOString();
  localStorage.setItem(LAST_SYNC_KEY, timestamp);
  localStorage.setItem(SYNC_SNAPSHOT_KEY, createSyncSnapshot());
  updateSyncBalk();
  toonMelding("Gegevens hersteld vanuit de cloud.");

  return { hersteld: true, laatsteSync: timestamp };
}

export function getSyncStatus() {
  const gebruiker = getGebruiker();
  const laatsteSync = localStorage.getItem(LAST_SYNC_KEY);
  const opgeslagenSnapshot = localStorage.getItem(SYNC_SNAPSHOT_KEY);
  const huidigeSnapshot = createSyncSnapshot();

  return {
    ingelogd: !!gebruiker,
    gebruiker,
    laatsteSync,
    heeftWijzigingen: opgeslagenSnapshot !== huidigeSnapshot
  };
}

onAuthStateChanged(auth, (firebaseUser) => {
  if (firebaseUser) {
    localStorage.setItem(USER_KEY, JSON.stringify({
      naam: firebaseUser.displayName || "",
      email: firebaseUser.email || ""
    }));
  } else {
    localStorage.removeItem(USER_KEY);
  }
  updateSyncBalk();
});

function getGebruiker() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch (error) {
    return null;
  }
}

function getSyncbareItems() {
  const items = [];

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const mapping = PREFIX_COLLECTIONS.find((prefixMapping) => key.startsWith(prefixMapping.prefix));

    if (mapping) {
      items.push({
        key,
        collectie: mapping.collectie,
        waarde: localStorage.getItem(key)
      });
    }
  }

  return items;
}

function parseWaarde(waarde) {
  try {
    return JSON.parse(waarde);
  } catch (error) {
    return waarde;
  }
}

function createSyncSnapshot() {
  return JSON.stringify(
    getSyncbareItems()
      .map(({ key, collectie, waarde }) => ({ key, collectie, waarde }))
      .sort((a, b) => a.key.localeCompare(b.key))
  );
}

function updateSyncBalk() {
  window.updateSyncBalk?.();
  window.dispatchEvent(new CustomEvent("brouwer:sync-status"));
}

function toonMelding(tekst) {
  if (typeof window.showToast === "function") {
    window.showToast(tekst);
  } else {
    alert(tekst);
  }
}

window.login = login;
window.logout = logout;
window.syncNaarCloud = syncNaarCloud;
window.herstelVanCloud = herstelVanCloud;
window.getSyncStatus = getSyncStatus;
