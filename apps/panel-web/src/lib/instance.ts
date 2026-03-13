const KEY = "ts3suite_selected_instance";

export function setSelectedInstanceId(id: string) {
  localStorage.setItem(KEY, id);
}

export function getSelectedInstanceId() {
  return localStorage.getItem(KEY) ?? "";
}