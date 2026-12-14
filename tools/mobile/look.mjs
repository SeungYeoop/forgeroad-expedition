// 둘러보기: 타이틀 → 거점 → 탐험 화면을 찍는다 (터치 조작층 배치 확인). 환경 변수 ONLY=run 이면 탐험만
export default async (T) => {
  await T.wait(9000);
  if (process.env.ONLY !== "run") {
    await T.shot("01_title");
    await T.ev(`window.__save.data.tutorialDone=!0;window.__game.scene.getScene("Title").scene.start("Hub");`);
    await T.wait(6000);
    await T.shot("02_hub");
  }
  await T.ev(`window.__game.scene.getScenes(true)[0].scene.start("Run");`);
  await T.wait(+(process.env.RW || 22000));
  await T.shot("03_run");
  await T.ev(`const t=document.getElementById("tc");t&&(t.style.visibility="hidden");`);
  await T.shot("04_run_notouch");
  await T.ev(`const t=document.getElementById("tc");t&&(t.style.visibility="");`);
};
