(function () {
    const daysEl = document.getElementById("cd-days");
    const hoursEl = document.getElementById("cd-hours");
    const minutesEl = document.getElementById("cd-minutes");
    const secondsEl = document.getElementById("cd-seconds");
    const labelEl = document.getElementById("countdown-label");
    const statusEl = document.getElementById("countdown-status");
    const summaryEl = document.getElementById("cd-summary");
    const previewEl = document.getElementById("preview-string");

    const targetInput = document.getElementById("target-datetime");
    const labelInput = document.getElementById("label-input");
    const configMessage = document.getElementById("config-message");
    const btnScrollConfig = document.getElementById("btn-scroll-config");
    const btnNow = document.getElementById("btn-now");
    const btnReset = document.getElementById("btn-reset");
    const presetButtons = document.querySelectorAll(".preset-btn");
    const themeSwatches = document.querySelectorAll(".theme-swatch");
    const form = document.getElementById("config-form");

    const modeInputs = form.querySelectorAll('input[name="mode"]');

    let countdownInterval = null;
    let currentConfig = {
        target: null,
        label: "Your next big thing",
        theme: "default",
        mode: "full",
    };

    function pad(n, width = 2) {
        const s = String(n);
        return s.length >= width ? s : "0".repeat(width - s.length) + s;
    }

    function setStatus(text, type = "normal") {
        statusEl.textContent = "status: " + text;
        if (type === "error") {
            statusEl.classList.remove("bg-red-200");
            statusEl.classList.add("bg-red-300");
        } else if (type === "done") {
            statusEl.classList.remove("bg-red-200");
            statusEl.classList.add("bg-red-400");
        } else {
            statusEl.classList.remove("bg-red-300", "bg-red-400");
            statusEl.classList.add("bg-red-200");
        }
    }

    function flipNumber(card, newValue) {
        const front = card.querySelector(".flip-front");
        const back = card.querySelector(".flip-back");
        const current = front.textContent;
        if (current === newValue) return;
        back.textContent = newValue;
        card.classList.add("flipped");
        setTimeout(() => {
            front.textContent = newValue;
            card.classList.remove("flipped");
        }, 300);
    }

    function updateURL() {
        const params = new URLSearchParams();
        if (currentConfig.target) {
            params.set("target", currentConfig.target.toISOString());
        }
        if (
            currentConfig.label &&
            currentConfig.label !== "Your next big thing"
        ) {
            params.set("label", currentConfig.label);
        }
        if (currentConfig.mode !== "full") {
            params.set("mode", currentConfig.mode);
        }
        const newURL =
            window.location.pathname +
            (params.toString() ? "?" + params.toString() : "");
        window.history.replaceState(null, "", newURL);
    }

    function applyTheme(theme) {
        currentConfig.theme = theme;
        document.body.classList.remove(
            "theme-default",
            "theme-acid",
            "theme-night",
            "theme-candy"
        );
        document.body.classList.add("theme-" + theme);

        // Simple visual tweaks (mostly background)
        if (theme === "night") {
            document.body.style.background = "#050816";
            document.body.style.color = "#fefce8";
        } else if (theme === "acid") {
            document.body.style.background = "#e1ff00";
            document.body.style.color = "#000";
        } else if (theme === "candy") {
            document.body.style.background = "#ffe4f7";
            document.body.style.color = "#000";
        } else {
            document.body.style.background = "#fdf7e3";
            document.body.style.color = "#000";
        }

        themeSwatches.forEach((sw) => {
            sw.classList.remove("ring-4", "ring-black");
            if (sw.dataset.theme === theme) {
                sw.classList.add("ring-4", "ring-black");
            }
        });
    }

    function updatePreviewString(diffObj, isPast) {
        if (!previewEl) return;
        const { days, hours, minutes, seconds } = diffObj;
        const base = `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(
            seconds
        )}s`;
        const label = currentConfig.label || "Your next big thing";

        if (currentConfig.mode === "compact") {
            const sign = isPast ? "+" : "-";
            previewEl.textContent = `T${sign}${days}d ${pad(
                hours
            )}h — ${label}`;
        } else {
            const suffix = isPast ? "ago" : "left";
            previewEl.textContent = `${base} ${suffix} — until: ${label}`;
        }
    }

    function computeDiff() {
        if (!currentConfig.target) {
            return {
                isPast: false,
                totalMs: 0,
                days: 0,
                hours: 0,
                minutes: 0,
                seconds: 0,
            };
        }
        const now = new Date();
        let diffMs = currentConfig.target - now;
        const isPast = diffMs < 0;
        diffMs = Math.abs(diffMs);

        const totalSeconds = Math.floor(diffMs / 1000);
        const days = Math.floor(totalSeconds / (24 * 3600));
        const hours = Math.floor((totalSeconds % (24 * 3600)) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        return { isPast, totalMs: diffMs, days, hours, minutes, seconds };
    }

    function render() {
        const { isPast, days, hours, minutes, seconds } = computeDiff();

        flipNumber(daysEl, String(days));
        flipNumber(hoursEl, pad(hours));
        flipNumber(minutesEl, pad(minutes));
        flipNumber(secondsEl, pad(seconds));

        const label = currentConfig.label || "Your next big thing";
        labelEl.textContent = "until: " + label;

        if (!currentConfig.target) {
            setStatus("not configured", "error");
            summaryEl.textContent = "Configure a target date/time below.";
            updatePreviewString(
                { days: 0, hours: 0, minutes: 0, seconds: 0 },
                false
            );
            return;
        }

        if (isPast) {
            setStatus("target passed", "done");
            summaryEl.textContent = `${days}d ${pad(hours)}h ${pad(
                minutes
            )}m ${pad(seconds)}s since "${label}".`;
        } else {
            setStatus("running", "normal");
            if (currentConfig.mode === "compact") {
                summaryEl.textContent = `T-${days}d ${pad(hours)}h ${pad(
                    minutes
                )}m • ${label}`;
            } else {
                summaryEl.textContent = `${days}d ${pad(hours)}h ${pad(
                    minutes
                )}m ${pad(seconds)}s left until "${label}".`;
            }
        }

        updatePreviewString({ days, hours, minutes, seconds }, isPast);
    }

    function startInterval() {
        if (countdownInterval) clearInterval(countdownInterval);
        countdownInterval = setInterval(render, 1000);
        render();
    }

    function setTargetFromInput() {
        const val = targetInput.value;
        if (!val) return null;
        // datetime-local is local time without timezone; construct Date safely
        const dt = new Date(val.replace("T", " ") + ":00");
        if (isNaN(dt.getTime())) return null;
        currentConfig.target = dt;
        return dt;
    }

    // Init default: now + 10 min
    function initDefaults() {
        const urlParams = new URLSearchParams(window.location.search);

        const targetParam = urlParams.get("target");
        const labelParam = urlParams.get("label");
        const modeParam = urlParams.get("mode");

        const now = new Date();
        let target = new Date(now.getTime() + 10 * 60 * 1000);
        let label = "Break ends";
        let mode = "full";

        if (targetParam) {
            const dt = new Date(targetParam);
            if (!isNaN(dt.getTime())) {
                target = dt;
                label = labelParam || "Your next big thing";
            }
        }

        if (labelParam && !targetParam) {
            label = labelParam;
        }

        if (modeParam === "compact") {
            mode = "compact";
        }

        currentConfig.target = target;
        currentConfig.label = label;
        currentConfig.mode = mode;

        labelInput.value = currentConfig.label;

        // Set mode radio
        const modeRadio = form.querySelector(
            `input[name="mode"][value="${mode}"]`
        );
        if (modeRadio) modeRadio.checked = true;

        // Format for datetime-local
        const localISO = new Date(
            target.getTime() - target.getTimezoneOffset() * 60000
        )
            .toISOString()
            .slice(0, 16);
        targetInput.value = localISO;

        applyTheme("default");
        setStatus("running");
        configMessage.textContent = targetParam
            ? `Loaded from URL: ${target.toString()}`
            : 'Default: 10 minutes from now, labeled "Break ends".';
        startInterval();
        updateURL();
    }

    // EVENTS
    btnScrollConfig.addEventListener("click", () => {
        document
            .getElementById("config")
            .scrollIntoView({ behavior: "smooth" });
    });

    btnNow.addEventListener("click", () => {
        const now = new Date();
        currentConfig.target = now;
        const localISO = new Date(
            now.getTime() - now.getTimezoneOffset() * 60000
        )
            .toISOString()
            .slice(0, 16);
        targetInput.value = localISO;
        setStatus("snapped to now");
        render();
        updateURL();
    });

    presetButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const minutes = parseInt(btn.dataset.preset, 10) || 0;
            const base = new Date();
            const target = new Date(base.getTime() + minutes * 60 * 1000);
            currentConfig.target = target;

            const localISO = new Date(
                target.getTime() - target.getTimezoneOffset() * 60000
            )
                .toISOString()
                .slice(0, 16);
            targetInput.value = localISO;

            configMessage.textContent = `Preset applied: +${minutes} minutes from now.`;
            setStatus("running");
            render();
            updateURL();
        });
    });

    themeSwatches.forEach((sw) => {
        sw.addEventListener("click", () => {
            applyTheme(sw.dataset.theme);
        });
    });

    modeInputs.forEach((input) => {
        input.addEventListener("change", () => {
            currentConfig.mode = input.value;
            render();
            updateURL();
        });
    });

    btnReset.addEventListener("click", () => {
        initDefaults();
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const t = setTargetFromInput();
        if (!t) {
            setStatus("invalid datetime", "error");
            configMessage.textContent =
                "Invalid date/time. Check your input or use a preset.";
            return;
        }

        currentConfig.label = labelInput.value.trim() || "Your next big thing";
        const selectedMode = Array.from(modeInputs).find((i) => i.checked);
        currentConfig.mode = selectedMode ? selectedMode.value : "full";

        configMessage.textContent = `Updated countdown to ${t.toString()} — "${
            currentConfig.label
        }".`;
        setStatus("running");
        startInterval();
        updateURL();
    });

    // Kick-off
    initDefaults();
})();
