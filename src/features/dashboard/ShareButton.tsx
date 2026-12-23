import { useState } from "react";
import { Share2, Copy } from "lucide-react";
import { shareToken } from "./share";
import type { Answers, Config } from "../../config/schema";
export function ShareButton({ answers, config }: { answers: Answers; config: Config }) {
  const [link, setLink] = useState("");
  const [message, setMessage] = useState("");
  async function create() {
    try {
      const url = new URL(location.href);
      url.hash = "share/" + await shareToken(answers, config);
      setLink(url.href);
      setMessage("");
    } catch { setMessage("Не удалось создать ссылку."); }
  }
  return <div className="share-control">
    <button className="secondary" onClick={() => { setLink(""); setMessage(""); const dialog = document.getElementById("share-dialog") as HTMLDialogElement; dialog.showModal(); }}><Share2 size={17}/> Поделиться результатами</button>
    <dialog id="share-dialog" className="share-dialog">
      <h2>Поделиться профилем</h2>
      <p>В ссылку входят все ответы, включая доход и личные сведения. Любой, у кого есть ссылка, сможет их прочитать. Передавайте её только выбранным людям.</p>
      {link ? <><label>Ссылка на профиль<textarea readOnly value={link} rows={3} onFocus={e=>e.target.select()}/></label><button className="primary" onClick={async()=>{try {await navigator.clipboard.writeText(link);setMessage("Ссылка скопирована.");} catch {setMessage("Выделите ссылку и скопируйте вручную.");}}}><Copy size={16}/> Скопировать ссылку</button></> : <button className="primary" onClick={create}>Создать ссылку со всеми ответами</button>}
      <p role="status">{message}</p>
      <form method="dialog"><button className="secondary">Закрыть</button></form>
    </dialog>
  </div>;
}
