// 動画はユーザーが明示的に再生する。ゲームの設定とは独立にする。
(() => {
    const video = document.querySelector("video");
    if (!video) return;
    try { video.volume = 0.35; } catch {}
    const pause = () => video.pause();
    addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
    if ("IntersectionObserver" in window) {
        new IntersectionObserver(entries => {
            if (!entries[0].isIntersecting) pause();
        }).observe(video);
    }
})();
