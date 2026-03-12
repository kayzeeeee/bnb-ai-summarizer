chrome.runtime.sendMessage({ action: "status" }, (res) => {
  const el = document.getElementById("st");
  if (res?.capturing) { el.textContent = "ACTIVE"; el.className = "val on"; }
  else { el.textContent = "INACTIVE"; el.className = "val off"; }
});
document.getElementById("options").addEventListener("click", () => chrome.runtime.openOptionsPage());
