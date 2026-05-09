const desktop = document.getElementById('desktop');
const btnRecover = document.getElementById('btn-recover');
let windowCount = 0;
const closedWindows = [];
const windowInstances = new Map();

desktop.addEventListener('click', (e) => {
  if (e.target === desktop || e.target.tagName === 'P') {
    windowCount++;
    const win = WindowManager.create({
      parent: desktop,
      title: `Ventana ${windowCount}`,
      width: 400,
      height: 300
    });

    win.main.innerHTML = `<div style="padding: 20px; color: #fff;">
      <h2>Ventana ${windowCount}</h2>
      <p>Contenido de prueba</p>
    </div>`;

    windowInstances.set(win.id, win);
  }
});

document.addEventListener('window-closed', (e) => {
  const win = windowInstances.get(e.detail.id);
  if (win) {
    closedWindows.push({
      state: win.getState(),
      content: win.main.innerHTML,
      parent: desktop
    });
    windowInstances.delete(e.detail.id);
  }
});

btnRecover.addEventListener('click', () => {
  if (closedWindows.length === 0) {
    return;
  }

  const lastWindow = closedWindows.pop();
  WindowManager.createFromState(lastWindow.parent, lastWindow.state, lastWindow.content);
});