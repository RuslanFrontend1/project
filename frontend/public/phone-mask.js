function applyPhoneMask(input) {
  input.addEventListener("input", () => {
    const digits = input.value.replace(/\D/g, "").slice(0, 12);
    input.value = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 9), digits.slice(9, 12)]
      .filter(Boolean)
      .join(" ");
  });
}

function setupPhoneInputs() {
  for (const id of ["phoneInput", "checkoutPhone"]) {
    const input = document.getElementById(id);
    if (input) applyPhoneMask(input);
  }

  document.getElementById("accountOpen")?.addEventListener("click", () => {
    window.setTimeout(() => document.getElementById("authForm")?.reset(), 50);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupPhoneInputs, { once: true });
} else {
  setupPhoneInputs();
}
