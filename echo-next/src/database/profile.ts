// Resolve once per tab. Pending writes must never follow a profile switch.
const key = "echo-active-profile";
function currentProfile() {
  try {
    const id = globalThis.sessionStorage?.getItem(key);
    return id === "2" || id === "3" ? id : "1";
  } catch {
    return "1";
  }
}
export const profile = currentProfile();
export const suffix = profile === "1" ? "" : "-profile-" + profile;
export function switchProfile(id: string) {
  if (!["1", "2", "3"].includes(id)) throw Error("Unknown profile");
  sessionStorage.setItem(key, id);
  location.reload();
}
