const THEMES = ["system", "light", "dark"];

const themeSource = (value) => (THEMES.includes(value) ? value : "system");

const windowBackground = (dark) => (dark ? "#1b1e24" : "#ffffff");

module.exports = { themeSource, windowBackground, THEMES };
