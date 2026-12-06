const STORAGE_KEY = "portal-vault-key";

export function getVaultKey() {
  return sessionStorage.getItem(STORAGE_KEY) || "";
}

export function setVaultKey(value) {
  sessionStorage.setItem(STORAGE_KEY, value);
}

export function clearVaultKey() {
  sessionStorage.removeItem(STORAGE_KEY);
}