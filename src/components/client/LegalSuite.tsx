"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Cookie, ShieldCheck, X } from "lucide-react";
import type { StudioSettings } from "@/lib/db/types";

export type LegalDocType = "privacy" | "consent" | "cookies" | "offer";

const COOKIE_CONSENT_KEY = "afina_cookie_consent";

interface LegalModalProps {
  doc: LegalDocType | null;
  settings: StudioSettings;
  onClose: () => void;
  onChangeDoc: (doc: LegalDocType) => void;
}

const LEGAL_TABS: Array<{ id: LegalDocType; label: string }> = [
  { id: "privacy", label: "Конфиденциальность" },
  { id: "consent", label: "Согласие на ПДн" },
  { id: "cookies", label: "Файлы Cookie" },
  { id: "offer", label: "Условия и оферта" },
];

export function LegalModal({
  doc,
  settings,
  onClose,
  onChangeDoc,
}: LegalModalProps) {
  useEffect(() => {
    if (!doc) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [doc, onClose]);

  return (
    <AnimatePresence>
      {doc && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Правовая информация и защита персональных данных"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-3 backdrop-blur-sm sm:items-center sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-ink/10 bg-ivory shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-ink/8 bg-surface/90 px-5 py-4 sm:px-7">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-soft text-rose-deep">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rose-deep">
                    {settings.studioName}
                  </p>
                  <h2 className="font-serif text-[22px] font-medium leading-tight text-ink">
                    Правовые документы
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть правовую информацию"
                className="touch-hit-expand flex h-9 w-9 items-center justify-center rounded-full border border-ink/10 bg-surface text-taupe transition-colors hover:text-ink active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-ink/8 bg-surface/60 px-5 py-2.5 sm:px-7">
              <div className="flex flex-wrap gap-1.5">
                {LEGAL_TABS.map((tab) => {
                  const active = doc === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onChangeDoc(tab.id)}
                      className={`relative min-h-[34px] rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                        active
                          ? "text-ivory"
                          : "border border-ink/10 bg-surface text-taupe hover:text-ink"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="legal-modal-tab"
                          transition={{ type: "spring", stiffness: 360, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-ink"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 text-[13px] leading-relaxed text-ink sm:px-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={doc}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-4"
                >
                  {doc === "privacy" && (
                    <>
                      <h3 className="font-serif text-[24px] font-medium text-ink">
                        Политика обработки персональных данных
                      </h3>
                      <p className="text-taupe">
                        Настоящая Политика разработана в соответствии с Федеральным
                        законом № 152-ФЗ «О персональных данных» и определяет порядок
                        обработки сведений гостей {settings.studioName}.
                      </p>
                      <div className="space-y-1.5 rounded-2xl border border-ink/8 bg-surface p-4">
                        <p>
                          <strong>Оператор:</strong> {settings.legalName}
                        </p>
                        <p className="tabular-nums">
                          <strong>ИНН / ОГРНИП:</strong> {settings.inn} / {settings.ogrnip}
                        </p>
                        <p>
                          <strong>Адрес студии:</strong> {settings.address}
                        </p>
                        <p>
                          <strong>Контактный email:</strong> {settings.email}
                        </p>
                      </div>
                      <p>
                        <strong>Какие данные обрабатываются:</strong> имя гостя,
                        контактный номер телефона, выбранная процедура, мастер, дата и
                        время визита, а также идентификатор чата Telegram при
                        добровольной подписке на уведомления.
                      </p>
                      <p>
                        <strong>Цели обработки:</strong> оформление и подтверждение
                        онлайн-записи, перенос или отмена визита по инициативе гостя,
                        направление сервисных напоминаний за 24, 8 и 2 часа до
                        процедуры, ведение истории посещений.
                      </p>
                      <p>
                        <strong>Срок хранения и отзыв согласия:</strong> персональные
                        данные хранятся до достижения целей обработки или до отзыва
                        согласия гостем путём обращения на {settings.email} либо по
                        телефону {settings.phone}.
                      </p>
                    </>
                  )}

                  {doc === "consent" && (
                    <>
                      <h3 className="font-serif text-[24px] font-medium text-ink">
                        Согласие на обработку персональных данных
                      </h3>
                      <p>
                        Отправляя заявку на сайте {settings.studioName}, я свободно,
                        своей волей и в своём интересе даю конкретное, предметное,
                        информированное, сознательное и однозначное согласие{" "}
                        <strong>{settings.legalName}</strong> (ИНН {settings.inn},
                        адрес: {settings.address}) на обработку моих персональных
                        данных (имя, номер телефона, сведения о записи и аккаунт
                        Telegram при подключении бота).
                      </p>
                      <p>
                        Обработка включает сбор, запись, систематизацию, хранение,
                        уточнение, использование для связи по визиту, направление
                        сервисных уведомлений о статусе записи и напоминаний за 24, 8 и
                        2 часа до процедуры, а также удаление или обезличивание.
                      </p>
                      <p>
                        Согласие действует до момента его отзыва путём направления
                        уведомления на электронную почту{" "}
                        <a
                          href={`mailto:${settings.email}`}
                          className="font-medium text-rose-deep underline"
                        >
                          {settings.email}
                        </a>
                        .
                      </p>
                    </>
                  )}

                  {doc === "cookies" && (
                    <>
                      <h3 className="font-serif text-[24px] font-medium text-ink">
                        Политика использования файлов Cookie
                      </h3>
                      <p>
                        Сайт {settings.studioName} использует технические файлы cookie и
                        локальное хранилище браузера (<code className="rounded bg-linen px-1.5 py-0.5 text-[12px]">localStorage</code>)
                        исключительно для корректной работы интерфейса, сохранения факта
                        принятия данного уведомления и обеспечения безопасности
                        служебной панели администратора (cookie сессии <code className="rounded bg-linen px-1.5 py-0.5 text-[12px]">HttpOnly</code>).
                      </p>
                      <p>
                        При просмотре встроенного виджета Яндекс Карт картографический
                        сервис может устанавливать собственные технические cookie в
                        соответствии с политикой конфиденциальности Яндекса.
                      </p>
                      <p>
                        Вы можете в любой момент ограничить или отключить сохранение
                        файлов cookie в настройках своего браузера.
                      </p>
                    </>
                  )}

                  {doc === "offer" && (
                    <>
                      <h3 className="font-serif text-[24px] font-medium text-ink">
                        Условия записи и публичная информация
                      </h3>
                      <p>
                        Информация об услугах, длительности процедур и стоимости,
                        размещённая на сайте {settings.studioName}, носит справочный
                        характер и не является публичной офертой в смысле положений
                        ст. 437 Гражданского кодекса РФ.
                      </p>
                      <p>
                        Итоговая стоимость ухода может уточняться мастером на очной
                        консультации перед началом процедуры с учётом длины волос,
                        состояния кожи и выбранных дополнительных этапов ухода, но
                        всегда согласовывается с гостем заранее.
                      </p>
                      <p>
                        При необходимости переноса или отмены визита просим предупредить
                        администратора минимум за 4 часа по телефону {settings.phone}{" "}
                        или через наш Telegram.
                      </p>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface CookieBannerProps {
  onOpenPolicy: (doc: LegalDocType) => void;
  hasBottomDock?: boolean;
}

export function CookieBanner({
  onOpenPolicy,
  hasBottomDock = false,
}: CookieBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  const acceptCookies = () => {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, "accepted");
    } catch {
      // Ignore storage failures
    }
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          aria-label="Уведомление об использовании файлов cookie"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.38, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed inset-x-3 z-40 mx-auto max-w-md rounded-[22px] border border-ink/12 bg-surface/95 p-4 pr-9 shadow-[0_20px_48px_-18px_rgba(31,26,24,0.25)] backdrop-blur-xl lg:inset-x-auto lg:bottom-5 lg:left-5 lg:right-auto lg:mx-0 ${
            hasBottomDock ? "bottom-[86px]" : "bottom-3"
          }`}
        >
          <button
            type="button"
            onClick={acceptCookies}
            aria-label="Закрыть уведомление о cookie"
            className="touch-hit-expand absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full text-taupe transition-colors hover:bg-linen hover:text-ink active:scale-95"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-soft text-rose-deep">
              <Cookie className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1 space-y-2.5">
              <p className="text-[12px] leading-relaxed text-ink">
                Мы используем файлы cookie и обрабатываем данные согласно{" "}
                <button
                  type="button"
                  onClick={() => onOpenPolicy("privacy")}
                  className="font-medium text-rose-deep underline underline-offset-2 hover:text-ink"
                >
                  Политике 152-ФЗ
                </button>{" "}
                для стабильной работы онлайн-записи.
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={acceptCookies}
                  className="btn-luxury min-h-[34px] rounded-full bg-ink px-4 text-[12px] font-semibold text-ivory hover:bg-rose-deep"
                >
                  Принять
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPolicy("cookies")}
                  className="min-h-[34px] rounded-full border border-ink/12 bg-ivory px-3.5 text-[12px] font-medium text-taupe hover:text-ink"
                >
                  Подробнее
                </button>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
