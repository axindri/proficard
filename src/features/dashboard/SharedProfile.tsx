import { useEffect, useState } from "react";
import { readToken, type SharedData } from "./share";
import { Dashboard } from "./Dashboard";
import { download } from "../../lib/files";
export function SharedProfile({ token, go }: { token: string; go: (page: string)=>void }) {
  const [data,setData] = useState<SharedData | null>(null);
  const [error,setError] = useState(false);
  useEffect(()=>{let active=true;readToken(token).then(d=>{if(active)setData(d)}).catch(()=>{if(active)setError(true)}); return ()=>{active=false};},[token]);
  if(error) return <section className="empty"><h1>Ссылка недоступна</h1><p>Проверьте, что ссылка скопирована полностью.</p><button className="primary" onClick={()=>go("home")}>На главную</button></section>;
  if(!data) return <p role="status">Открываем профиль…</p>;
  return <><div className="shared-banner"><strong>Профиль по ссылке</strong><p>Просмотр снимка результатов. Ваши собственные данные сохранены.</p><button className="secondary" onClick={()=>download("proficard-shared.json",JSON.stringify({answers:data.answers},null,2))}>Скачать ответы</button></div><Dashboard go={go} shared={data}/><section className="report-section"><h2>Все ответы</h2><dl className="answer-list">{Object.entries(data.answers).map(([id,value])=><div key={id}><dt>{data.config.questions.find(q=>q.id===id)?.title??id}</dt><dd>{Array.isArray(value)?value.join(", "):String(value)}</dd></div>)}</dl></section></>;
}
