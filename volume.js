// 同じタブの次の起動だけに渡す。URL と永続設定は音を出す許可にしない。
(() => {
    "use strict";
    const channels = ["music", "sfx"];
    const silent = () => ({ music: 0, sfx: 0 });
    const valid = levels => levels && channels.every(k =>
        Number.isInteger(levels[k]) && levels[k] >= 0 && levels[k] <= 100);
    const active = levels => !!(levels.music || levels.sfx);

    class Settings {
        constructor(id, play = false) {
            this.key = "boxel." + id + ".mix.v2";
            this.last = { music: 20, sfx: 20 };
            this.levels = silent();
            try {
                const last = JSON.parse(localStorage.getItem(this.key));
                if (valid(last) && active(last)) this.last = last;
            } catch {}
            if (!play) return;
            try {
                const pending = sessionStorage.getItem(this.key);
                sessionStorage.removeItem(this.key);
                if (!pending || performance.getEntriesByType("navigation")[0]?.type !== "navigate") return;
                const { at, path, levels } = JSON.parse(pending);
                const age = performance.timeOrigin - at;
                if (path === location.pathname + location.search + location.hash &&
                    Number.isFinite(at) && age >= -1000 && age < 30000 && valid(levels)) {
                    this.set(levels);
                }
            } catch {}
        }
        get on() { return active(this.levels); }
        set(levels) {
            if (!valid(levels)) throw Error("Invalid game volume");
            this.levels = { music: levels.music, sfx: levels.sfx };
            if (this.on) this.last = this.levels;
        }
        toggle() { this.set(this.on ? silent() : this.last); }
        mute() { this.set(silent()); }
        remember() {
            if (this.on) {
                try { localStorage.setItem(this.key, JSON.stringify(this.levels)); } catch {}
            }
        }
        pass(link) {
            try {
                sessionStorage.removeItem(this.key);
                if (!this.on || link.origin !== location.origin) return;
                sessionStorage.setItem(this.key, JSON.stringify({
                    at: Date.now(), path: link.pathname + link.search + link.hash, levels: this.levels
                }));
            } catch {}
        }
        // 各チャンネルを独立に操作する。片方を 0 にしたときに他方を変更しない。
        bind(root, changed) {
            const inputs = channels.map(k => root.querySelector('input[data-channel="' + k + '"]'));
            const sync = () => {
                inputs.forEach((el, i) => {
                    const n = this.levels[channels[i]];
                    el.value = String(n);
                    el.setAttribute("aria-valuetext", n ? n + "%" : "消音");
                    el.parentNode.querySelector("output").textContent = n + "%";
                });
                const toggle = root.querySelector("[data-mute]");
                if (!toggle) return;
                toggle.setAttribute("aria-pressed", String(this.on));
                toggle.setAttribute("aria-label", this.on ? "ゲームを消音" :
                    "音を戻す BGM " + this.last.music + "% 効果音 " + this.last.sfx + "%");
            };
            inputs.forEach((el, i) => el.addEventListener("input", () => {
                this.set({ ...this.levels, [channels[i]]: el.valueAsNumber });
                sync();
                changed();
            }));
            sync();
            return sync;
        }
    }

    // ゲーム側で作った同一のバスに接続する。録画のミックスや PV の音量は変えない。
    class Buses {
        constructor(context, dest) {
            this.context = context;
            this.ramps = {};
            for (const key of channels) {
                this[key] = context.createGain();
                this[key].gain.value = 0;
                this[key].connect(dest);
            }
        }
        apply(levels, reset = false) {
            if (!valid(levels)) throw Error("Invalid bus gain");
            const t = this.context.currentTime;
            for (const k of channels) {
                const last = this.ramps[k], to = levels[k] / 100;
                if (!reset && (last?.to ?? 0) === to) continue;
                const param = this[k].gain;
                // 音源のない間は AudioParam.value が古い値を返すことがある。
                // 自分で予約した直線から現在値を求め、消音からの復帰は必ず 0 から始める。
                const start = reset || !last?.to;
                const progress = start ? 0 : Math.min(1, (t - last.at) / (last.end - last.at));
                const from = start ? 0 : last.from + (last.to - last.from) * progress;
                const end = !to ? t + 0.015 : start ? t + 1.2 : Math.max(t + 0.015, last.end);
                param.cancelScheduledValues(t);
                param.setValueAtTime(from, t);
                param.linearRampToValueAtTime(to, end);
                this.ramps[k] = { from, to, at: t, end };
            }
        }
    }
    window.BoxelSound = { Settings, Buses };

    const root = document.querySelector("[data-trial-settings]");
    if (!root) return;
    const options = new Settings(root.dataset.trialSettings);
    const sync = options.bind(root, () => {});
    root.querySelector("[data-mute]").addEventListener("click", () => {
        options.toggle();
        sync();
    });
    root.hidden = false;
    window.addEventListener("pageshow", event => {
        if (event.persisted) options.mute();
        sync();
    });
    document.querySelectorAll("a[data-launch]").forEach(link => {
        link.addEventListener("click", event => {
            if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey ||
                event.altKey || link.target === "_blank") return;
            options.pass(link);
        });
    });
})();
