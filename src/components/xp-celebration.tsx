import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { getLevelInfo } from "@/lib/game";
import type { CompletionResult } from "@/lib/ecolevel.types";
import { PixelIcon } from "./pixel-icon";

const XpContext = createContext<(result: CompletionResult, previousXp: number) => void>(() => undefined);

export function useXpCelebration() {
  return useContext(XpContext);
}

export function XpProvider({ children }: { children: ReactNode }) {
  const [result, setResult] = useState<CompletionResult | null>(null);
  const [previousXp, setPreviousXp] = useState(0);
  const [showOverlay, setShowOverlay] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const celebrate = useCallback((next: CompletionResult, before: number) => {
    setResult(next);
    setPreviousXp(before);
    const beforeLevel = getLevelInfo(before);
    const afterLevel = getLevelInfo(next.xp);
    setShowOverlay(afterLevel.level > beforeLevel.level || afterLevel.stage > beforeLevel.stage);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setResult(null), 1450);
  }, []);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const before = getLevelInfo(previousXp);
  const after = getLevelInfo(result?.xp ?? 0);
  const stageUp = after.stage > before.stage;

  return (
    <XpContext.Provider value={celebrate}>
      {children}
      {result ? <div className="xp-float" role="status">+{result.gained} XP</div> : null}
      {result && showOverlay ? (
        <div className="celebration-overlay" role="dialog" aria-modal="true" aria-label="Você evoluiu" onClick={() => setShowOverlay(false)}>
          <div className="panel celebration-card" onClick={(event) => event.stopPropagation()}>
            <PixelIcon name={stageUp ? "house" : "star"} />
            <h2>{stageUp ? `Etapa ${after.stage} desbloqueada!` : `Nível ${after.level}!`}</h2>
            <p>{stageUp ? "Novas construções e áreas verdes chegaram à sua comunidade." : "Cada pequena atitude fez você crescer. Continue assim!"}</p>
            <div className="grid-two">
              <button className="btn" type="button" onClick={() => setShowOverlay(false)}>Continuar</button>
              {stageUp ? <Link className="btn btn-primary" to="/village">Ver a vila</Link> : null}
            </div>
          </div>
        </div>
      ) : null}
    </XpContext.Provider>
  );
}
