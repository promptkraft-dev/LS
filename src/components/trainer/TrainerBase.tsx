"use client";

import React, { useState, useRef, useEffect } from "react";
import moduleData from "@/data/m_de_a2_einheit1.json";
import AudioButton from "./AudioButton";
import { useLocale } from "@/context/LocaleContext";
import ruDict from "@/dictionaries/ru.json";
import frDict from "@/dictionaries/fr.json";

// Определение перечисления для состояний конечного автомата
export enum TrainerState {
  THEORY_VOCAB = "THEORY_VOCAB",
  DRILL_PASSIVE = "DRILL_PASSIVE",
  DRILL_LISTEN_PASSIVE = "DRILL_LISTEN_PASSIVE",
  DRILL_ACTIVE = "DRILL_ACTIVE",
  THEORY_GRAMMAR = "THEORY_GRAMMAR",
  DRILL_ARTICLE_DECLENSION = "DRILL_ARTICLE_DECLENSION",
  DRILL_GRAMMAR = "DRILL_GRAMMAR",
  COMPLETED = "COMPLETED",
}

interface VocabularyItem {
  id: string;
  target_clean: string;
  plural_form?: string;
  native: { ru: string; fr: string };
  secondary_info?: string;
  tags?: string[];
  drills?: string[];
}

interface GrammarItem {
  id: string;
  target_sentence_clean: string;
  native: { ru: string; fr: string };
  sentence_blocks?: string[];
  tags?: string[];
  drills?: string[];
}

interface ArticleDrillItem {
  id: string;
  sentence_before: string;
  sentence_after: string;
  correct_answer: string;
  explanation: { ru: string; fr: string };
  options: string[];
}

// Примитивная SVG-иконка: два наложенных квадрата для обозначения множественности
const PluralIcon = ({ className = "text-gray-400" }: { className?: string }) => (
  <svg
    className={`w-4 h-4 inline-block align-text-bottom ${className}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect x="9" y="9" width="11" height="11" rx="1.5" />
    <path d="M5 15H4a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 4 4h8a1.5 1.5 0 0 1 1.5 1.5V6" />
  </svg>
);

export default function TrainerBase() {
  const { nativeLocale, uiLocale } = useLocale();
  const dict = uiLocale === "ru" ? ruDict : frDict;
  const [currentState, setCurrentState] = useState<TrainerState>(
    TrainerState.THEORY_VOCAB
  );

  const vocabulary: VocabularyItem[] = moduleData.content.vocabulary;
  const grammar: GrammarItem[] = moduleData.content.grammar;

  // Состояния для интерактивной фазы пассивного дриллинга (DRILL_PASSIVE)
  const [drillQueue, setDrillQueue] = useState<VocabularyItem[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [drillSubStage, setDrillSubStage] = useState<1 | 2>(1);
  const [currentOptions, setCurrentOptions] = useState<VocabularyItem[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);

  // Состояния для интерактивной фазы аудирования (DRILL_LISTEN_PASSIVE)
  const [listenQueue, setListenQueue] = useState<VocabularyItem[]>([]);
  const [listenCompletedCount, setListenCompletedCount] = useState(0);
  const [listenOptions, setListenOptions] = useState<VocabularyItem[]>([]);
  const [listenSelectedOption, setListenSelectedOption] = useState<string | null>(null);
  const [listenIsAnswered, setListenIsAnswered] = useState(false);

  // Состояния для интерактивной фазы активного дриллинга (DRILL_ACTIVE)
  const [activeQueue, setActiveQueue] = useState<VocabularyItem[]>([]);
  const [activeInput, setActiveInput] = useState("");
  const [activeCompletedCount, setActiveCompletedCount] = useState(0);
  const [activeIsAnswered, setActiveIsAnswered] = useState(false);
  const [activeIsCorrect, setActiveIsCorrect] = useState(false);

  // Состояния для интерактивной фазы склонения артиклей (DRILL_ARTICLE_DECLENSION)
  const [articleQueue, setArticleQueue] = useState<ArticleDrillItem[]>([]);
  const [articleCompletedCount, setArticleCompletedCount] = useState(0);
  const [articleSelectedOption, setArticleSelectedOption] = useState<string | null>(null);
  const [articleIsCorrect, setArticleIsCorrect] = useState(false);
  const [articleWrongOption, setArticleWrongOption] = useState<string | null>(null);

  // Состояния для интерактивной фазы сборки предложений (DRILL_GRAMMAR)
  interface DrillBlock {
    id: string;
    text: string;
  }
  const [grammarQueue, setGrammarQueue] = useState<GrammarItem[]>([]);
  const [grammarCompletedCount, setGrammarCompletedCount] = useState(0);
  const [grammarBank, setGrammarBank] = useState<DrillBlock[]>([]);
  const [assembledBlocks, setAssembledBlocks] = useState<DrillBlock[]>([]);
  const [grammarIsAnswered, setGrammarIsAnswered] = useState(false);
  const [grammarIsCorrect, setGrammarIsCorrect] = useState(false);

  // Ref для поля ввода
  const inputRef = useRef<HTMLInputElement>(null);

  // Функция для генерации 1 правильного ответа и 3 дистракторов
  const generateOptionsForWord = (word: VocabularyItem, stage: 1 | 2) => {
    const isNoun = word.tags?.includes("noun");
    // Выбираем слова той же части речи (существительное к существительным, остальные к остальным)
    const pool = vocabulary.filter(
      (v) => v.id !== word.id && v.tags?.includes("noun") === isNoun
    );

    // Случайным образом перемешиваем и берем 3 дистрактора
    const distractors = [...pool]
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    // Объединяем с правильным ответом и перемешиваем
    const allOptions = [...distractors, word].sort(() => Math.random() - 0.5);
    setCurrentOptions(allOptions);
  };

  // Функция для генерации 1 правильного ответа и 3 дистракторов для аудирования
  const generateOptionsForListenWord = (word: VocabularyItem) => {
    const isNoun = word.tags?.includes("noun");
    const pool = vocabulary.filter(
      (v) => v.id !== word.id && v.tags?.includes("noun") === isNoun
    );

    let distractors = [...pool]
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    if (distractors.length < 3) {
      const generalPool = vocabulary.filter((v) => v.id !== word.id);
      distractors = [...generalPool]
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
    }

    const allOptions = [...distractors, word].sort(() => Math.random() - 0.5);
    setListenOptions(allOptions);
  };

  // Функция для перехода к следующему состоянию
  const transitionTo = (nextState: TrainerState) => {
    if (nextState === TrainerState.DRILL_PASSIVE) {
      // Инициализируем пассивный дриллинг: перемешиваем очередь для Этапа 1
      const shuffledQueue = [...vocabulary].sort(() => Math.random() - 0.5);
      setDrillQueue(shuffledQueue);
      setCompletedCount(0);
      setDrillSubStage(1);
      setSelectedOption(null);
      setIsAnswered(false);
      if (shuffledQueue.length > 0) {
        generateOptionsForWord(shuffledQueue[0], 1);
      }
    } else if (nextState === TrainerState.DRILL_LISTEN_PASSIVE) {
      // Инициализируем аудирование: перемешиваем очередь
      const shuffledQueue = [...vocabulary].sort(() => Math.random() - 0.5);
      setListenQueue(shuffledQueue);
      setListenCompletedCount(0);
      setListenSelectedOption(null);
      setListenIsAnswered(false);
      if (shuffledQueue.length > 0) {
        generateOptionsForListenWord(shuffledQueue[0]);
      }
    } else if (nextState === TrainerState.DRILL_ACTIVE) {
      // Инициализируем активный дриллинг: перемешиваем очередь
      const shuffledQueue = [...vocabulary].sort(() => Math.random() - 0.5);
      setActiveQueue(shuffledQueue);
      setActiveInput("");
      setActiveCompletedCount(0);
      setActiveIsAnswered(false);
      setActiveIsCorrect(false);
    } else if (nextState === TrainerState.DRILL_ARTICLE_DECLENSION) {
      const drills: ArticleDrillItem[] = (moduleData.content as any).article_drills || [];
      setArticleQueue(drills);
      setArticleCompletedCount(0);
      setArticleSelectedOption(null);
      setArticleIsCorrect(false);
      setArticleWrongOption(null);
    } else if (nextState === TrainerState.DRILL_GRAMMAR) {
      // Инициализируем дриллинг грамматики: перемешиваем очередь
      const shuffledQueue = [...grammar].sort(() => Math.random() - 0.5);
      setGrammarQueue(shuffledQueue);
      setGrammarCompletedCount(0);
      setGrammarIsAnswered(false);
      setGrammarIsCorrect(false);
      setAssembledBlocks([]);
      if (shuffledQueue.length > 0) {
        const firstItem = shuffledQueue[0];
        const blocks = (firstItem.sentence_blocks || []).map((text, idx) => ({
          id: `${firstItem.id}_block_${idx}`,
          text
        }));
        setGrammarBank([...blocks].sort(() => Math.random() - 0.5));
      }
    }
    setCurrentState(nextState);
  };

  // Автоматический фокус поля ввода при загрузке нового слова или очистке ответа в DRILL_ACTIVE
  useEffect(() => {
    if (
      currentState === TrainerState.DRILL_ACTIVE &&
      activeQueue.length > 0 &&
      !activeIsAnswered
    ) {
      inputRef.current?.focus();
    }
  }, [currentState, activeQueue, activeIsAnswered]);

  // Вставка спецсимвола в поле ввода в позицию курсора на десктопе
  const insertUmlaut = (char: string) => {
    const input = inputRef.current;
    if (!input) return;

    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? 0;
    const newText = activeInput.substring(0, start) + char + activeInput.substring(end);
    
    setActiveInput(newText);

    // Возвращаем фокус и сдвигаем курсор за вставленный символ
    setTimeout(() => {
      input.focus();
      input.setSelectionRange(start + char.length, start + char.length);
    }, 0);
  };

  // Обработчик клика по кнопке ответа в DRILL_PASSIVE
  const handleOptionClick = (option: VocabularyItem) => {
    if (isAnswered) return;

    setSelectedOption(option.id);
    setIsAnswered(true);

    const currentWord = drillQueue[0];
    const isCorrect = option.id === currentWord.id;

    if (isCorrect) {
      // Если правильно — переходим к следующему слову через 1.2 секунды
      setTimeout(() => {
        handleNextWord(true);
      }, 1200);
    } else {
      // Если неверно — слово добавляется в конец очереди (пользователь нажмет кнопку «Далее»)
    }
  };

  // Переход к следующему слову в DRILL_PASSIVE
  const handleNextWord = (wasCorrect: boolean) => {
    const newQueue = [...drillQueue];
    const current = newQueue.shift();

    if (wasCorrect) {
      // Удаляем слово из очереди
      setCompletedCount((prev) => prev + 1);
    } else if (current) {
      // Добавляем слово в конец очереди для повторения
      newQueue.push(current);
    }

    setDrillQueue(newQueue);
    setSelectedOption(null);
    setIsAnswered(false);

    if (newQueue.length > 0) {
      generateOptionsForWord(newQueue[0], drillSubStage);
    } else {
      // Очередь пуста для текущего этапа
      if (drillSubStage === 1) {
        // Переходим ко второму этапу (Воспроизведение: RU -> DE)
        setDrillSubStage(2);
        setCompletedCount(0);
        const shuffledQueue = [...vocabulary].sort(() => Math.random() - 0.5);
        setDrillQueue(shuffledQueue);
        generateOptionsForWord(shuffledQueue[0], 2);
      } else {
        // Оба этапа пройдены — переход к DRILL_LISTEN_PASSIVE
        transitionTo(TrainerState.DRILL_LISTEN_PASSIVE);
      }
    }
  };

  // Обработчик клика по кнопке ответа в DRILL_LISTEN_PASSIVE
  const handleListenOptionClick = (option: VocabularyItem) => {
    if (listenIsAnswered) return;

    setListenSelectedOption(option.id);
    setListenIsAnswered(true);
  };

  // Переход к следующему слову в DRILL_LISTEN_PASSIVE
  const handleListenNextWord = (wasCorrect: boolean) => {
    const newQueue = [...listenQueue];
    const current = newQueue.shift();

    if (wasCorrect) {
      setListenCompletedCount((prev) => prev + 1);
    } else if (current) {
      // Отправляем неверное слово в конец очереди
      newQueue.push(current);
    }

    setListenQueue(newQueue);
    setListenSelectedOption(null);
    setListenIsAnswered(false);

    if (newQueue.length > 0) {
      generateOptionsForListenWord(newQueue[0]);
    } else {
      // Все слова в фазе аудирования пройдены — переход к DRILL_ACTIVE
      transitionTo(TrainerState.DRILL_ACTIVE);
    }
  };

  // Обработчик клика по артиклю в DRILL_ARTICLE_DECLENSION
  const handleArticleOptionClick = (option: string) => {
    if (articleIsCorrect) return;

    const currentDrill = articleQueue[0];
    if (!currentDrill) return;

    if (option === currentDrill.correct_answer) {
      setArticleSelectedOption(option);
      setArticleIsCorrect(true);
      setArticleWrongOption(null);
    } else {
      // Показать индикацию ошибки (shake-эффект)
      setArticleWrongOption(option);
      // Очистить неверный выбор через некоторое время, чтобы можно было нажать снова
      setTimeout(() => {
        setArticleWrongOption(null);
      }, 300);
    }
  };

  // Переход к следующему предложению в DRILL_ARTICLE_DECLENSION
  const handleArticleNext = () => {
    const newQueue = [...articleQueue];
    newQueue.shift();

    setArticleQueue(newQueue);
    setArticleCompletedCount((prev) => prev + 1);
    setArticleSelectedOption(null);
    setArticleIsCorrect(false);
    setArticleWrongOption(null);

    if (newQueue.length === 0) {
      // Все предложения пройдены — переходим к сборке предложений
      transitionTo(TrainerState.DRILL_GRAMMAR);
    }
  };

  // Обработка отправки ввода в DRILL_ACTIVE
  const handleActiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIsAnswered || !activeInput.trim()) return;

    const currentWord = activeQueue[0];
    const userAns = activeInput.trim().toLowerCase();
    const correctAns = currentWord.target_clean.trim().toLowerCase();

    const correct = userAns === correctAns;

    setActiveIsCorrect(correct);
    setActiveIsAnswered(true);

    if (correct) {
      // Если правильно — переходим автоматически через 1.2 секунды
      setTimeout(() => {
        handleActiveNext(true);
      }, 1200);
    } else {
      // При ошибке ждем пока пользователь ознакомится и нажмет кнопку «Понятно»
    }
  };

  // Переход к следующему слову в DRILL_ACTIVE
  const handleActiveNext = (wasCorrect: boolean) => {
    const newQueue = [...activeQueue];
    const current = newQueue.shift();

    if (wasCorrect) {
      setActiveCompletedCount((prev) => prev + 1);
    } else if (current) {
      // Отправляем неверное слово в конец очереди
      newQueue.push(current);
    }

    setActiveQueue(newQueue);
    setActiveInput("");
    setActiveIsAnswered(false);
    setActiveIsCorrect(false);

    if (newQueue.length === 0) {
      // Все слова в фазе активного ввода пройдены — переходим к теории грамматики
      transitionTo(TrainerState.THEORY_GRAMMAR);
    }
  };

  // Обработчики кликов по блокам в DRILL_GRAMMAR
  const handleBlockClickInBank = (block: DrillBlock) => {
    if (grammarIsAnswered && grammarIsCorrect) return;

    if (grammarIsAnswered) {
      setGrammarIsAnswered(false);
      setGrammarIsCorrect(false);
    }

    setGrammarBank((prev) => prev.filter((b) => b.id !== block.id));
    setAssembledBlocks((prev) => [...prev, block]);
  };

  const handleBlockClickInWorkspace = (block: DrillBlock) => {
    if (grammarIsAnswered && grammarIsCorrect) return;

    if (grammarIsAnswered) {
      setGrammarIsAnswered(false);
      setGrammarIsCorrect(false);
    }

    setAssembledBlocks((prev) => prev.filter((b) => b.id !== block.id));
    setGrammarBank((prev) => [...prev, block]);
  };

  const handleCheckGrammar = () => {
    if (assembledBlocks.length === 0) return;
    const currentWord = grammarQueue[0];
    if (!currentWord) return;

    const correctOrder = currentWord.sentence_blocks || [];
    const currentOrder = assembledBlocks.map((b) => b.text);

    const isCorrect =
      currentOrder.length === correctOrder.length &&
      currentOrder.every((val, index) => val === correctOrder[index]);

    setGrammarIsCorrect(isCorrect);
    setGrammarIsAnswered(true);
  };

  const handleResetCurrentGrammar = () => {
    const currentWord = grammarQueue[0];
    if (!currentWord) return;

    setGrammarIsAnswered(false);
    setGrammarIsCorrect(false);
    setAssembledBlocks([]);

    const blocks = (currentWord.sentence_blocks || []).map((text, idx) => ({
      id: `${currentWord.id}_block_${idx}`,
      text
    }));
    setGrammarBank([...blocks].sort(() => Math.random() - 0.5));
  };

  const handleNextGrammar = () => {
    const newQueue = [...grammarQueue];
    newQueue.shift();

    setGrammarQueue(newQueue);
    setGrammarCompletedCount((prev) => prev + 1);
    setGrammarIsAnswered(false);
    setGrammarIsCorrect(false);
    setAssembledBlocks([]);

    if (newQueue.length > 0) {
      const nextWord = newQueue[0];
      const blocks = (nextWord.sentence_blocks || []).map((text, idx) => ({
        id: `${nextWord.id}_block_${idx}`,
        text
      }));
      setGrammarBank([...blocks].sort(() => Math.random() - 0.5));
    } else {
      transitionTo(TrainerState.COMPLETED);
    }
  };

  const handleReset = () => {
    setCurrentState(TrainerState.THEORY_VOCAB);
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      {/* Панель отладки переходов */}
      <div className="flex flex-wrap gap-2 p-3 bg-gray-300/40 border border-gray-400 rounded text-xs items-center">
        <span className="font-bold text-gray-700">Навигация отладки:</span>
        {Object.values(TrainerState).map((state) => (
          <button
            key={state}
            type="button"
            onClick={() => transitionTo(state)}
            className={`px-2 py-1 rounded border transition-colors cursor-pointer ${
              currentState === state
                ? "bg-yellow-400 border-yellow-500 text-gray-955 font-bold"
                : "bg-white border-gray-350 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {state}
          </button>
        ))}
      </div>

      {/* Заголовок модуля - без рамок и фонов */}
      <div className="pb-4 border-b border-gray-400">
        <h1 className="text-2xl font-bold text-gray-900">
          {moduleData.module_title}
        </h1>
        <div className="mt-2 flex items-center justify-between text-xs text-gray-600">
          <span>Модуль: {moduleData.module_id}</span>
          <span className="bg-gray-300 text-gray-800 px-2 py-0.5 rounded font-mono uppercase font-semibold">
            {currentState}
          </span>
        </div>
      </div>

      {/* Контентная область в зависимости от состояния */}
      <div className="py-2">
        {(() => {
          switch (currentState) {
            case TrainerState.THEORY_VOCAB:
              return (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 mb-2">
                      {dict.trainer.title}
                    </h2>
                    <p className="text-sm text-gray-600">
                      {dict.trainer.subtitle}
                    </p>
                  </div>

                  {/* Сетка карточек: существительные на цветных плашках, остальные на белых */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {vocabulary.map((item) => {
                      const isNoun = item.tags?.includes("noun");
                      
                      // Стили по умолчанию для глаголов/прилагательных (белый фон)
                      let bgClass = "bg-white border-gray-300 text-gray-900 shadow-sm";
                      let textMainClass = "text-gray-900 font-bold";
                      let textSubClass = "text-gray-500";
                      let textNativeClass = "text-gray-700";
                      let iconClass = "text-gray-400";

                      if (isNoun) {
                        if (item.tags?.includes("maskulin")) {
                          bgClass = "bg-blue-500 text-black border-blue-600 shadow-sm";
                          textMainClass = "text-black font-extrabold";
                          textSubClass = "text-gray-900 font-semibold";
                          textNativeClass = "text-gray-900 font-medium";
                          iconClass = "text-black";
                        } else if (item.tags?.includes("feminin")) {
                          bgClass = "bg-red-500 text-black border-red-600 shadow-sm";
                          textMainClass = "text-black font-extrabold";
                          textSubClass = "text-gray-900 font-semibold";
                          textNativeClass = "text-gray-900 font-medium";
                          iconClass = "text-black";
                        } else if (item.tags?.includes("neutrum")) {
                          bgClass = "bg-green-500 text-black border-green-600 shadow-sm";
                          textMainClass = "text-black font-extrabold";
                          textSubClass = "text-gray-900 font-semibold";
                          textNativeClass = "text-gray-900 font-medium";
                          iconClass = "text-black";
                        }
                      }

                      return (
                        <div
                          key={item.id}
                          className={`${bgClass} rounded-md p-4 border flex flex-col justify-between space-y-2 shadow-sm hover:shadow-md transition-shadow`}
                        >
                          <div className="flex justify-between items-start gap-4">
                            <div className="space-y-1">
                              {/* Главное слово и множественное число */}
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span className={`text-lg ${textMainClass}`}>
                                  {item.target_clean}
                                </span>
                                {item.plural_form && (
                                  <span className={`text-xs ${textSubClass} flex items-center gap-1`}>
                                    <PluralIcon className={iconClass} /> {item.plural_form}
                                  </span>
                                )}
                              </div>

                              {/* Дополнительная информация (управление, формы) */}
                              {item.secondary_info && (
                                <div className={`text-xs ${textSubClass} font-mono italic`}>
                                  {item.secondary_info}
                                </div>
                              )}
                            </div>
                            <div className="flex-shrink-0">
                              <AudioButton id={item.id} autoPlay={vocabulary.indexOf(item) === 0} />
                            </div>
                          </div>

                          {/* Перевод */}
                          <div className={`text-sm ${textNativeClass}`}>
                            {item.native[nativeLocale]}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-4 border-t border-gray-300 flex justify-end">
                    <button
                      onClick={() => transitionTo(TrainerState.DRILL_PASSIVE)}
                      className="w-full sm:w-auto px-6 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-gray-955 text-sm font-bold rounded shadow transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500 cursor-pointer"
                    >
                      {dict.buttons.understand}
                    </button>
                  </div>
                </div>
              );

            case TrainerState.DRILL_PASSIVE:
              if (drillQueue.length === 0) return null;
              const currentWordPassive = drillQueue[0];
              const progressPassive = (completedCount / vocabulary.length) * 100;

              return (
                <div className="space-y-8 max-w-xl mx-auto py-4">
                  {/* Подэтапы */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <h2 className="text-xs font-bold text-yellow-600 tracking-wide uppercase">
                        {drillSubStage === 1
                          ? (uiLocale === "ru" 
                              ? `Этап 1: Распознавание (DE ➔ ${nativeLocale.toUpperCase()})` 
                              : `Étape 1 : Reconnaissance (DE ➔ ${nativeLocale.toUpperCase()})`)
                          : (uiLocale === "ru" 
                              ? `Этап 2: Воспроизведение (${nativeLocale.toUpperCase()} ➔ DE)` 
                              : `Étape 2 : Production (${nativeLocale.toUpperCase()} ➔ DE)`)}
                      </h2>
                      <span className="text-xs font-semibold bg-gray-300 text-gray-800 px-2 py-0.5 rounded">
                        {uiLocale === "ru" ? `Шаг ${drillSubStage} из 2` : `Étape ${drillSubStage} de 2`}
                      </span>
                    </div>
                    <div className="text-center py-6 space-y-2">
                      <div className="flex items-center justify-center gap-3">
                        <span className="text-3xl font-extrabold text-gray-900">
                          {drillSubStage === 1
                            ? currentWordPassive.target_clean
                            : currentWordPassive.native[nativeLocale]}
                        </span>
                        {drillSubStage === 1 && (
                          <AudioButton id={currentWordPassive.id} autoPlay={false} />
                        )}
                      </div>
                      {drillSubStage === 1 && currentWordPassive.secondary_info && (
                        <div className="text-xs text-gray-500 font-mono italic mt-1">
                          {currentWordPassive.secondary_info}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Варианты ответов */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {currentOptions.map((option) => {
                      const isSelected = selectedOption === option.id;
                      const isCorrect = option.id === currentWordPassive.id;

                      if (drillSubStage === 1) {
                        // Этап 1: Ответы на русском языке (обычные белые кнопки)
                        let btnClass =
                          "bg-white border-gray-300 text-gray-900 hover:bg-gray-50 shadow-sm";

                        if (isAnswered) {
                          if (isCorrect) {
                            btnClass = "bg-green-200 border-green-400 text-black font-semibold";
                          } else if (isSelected) {
                            btnClass = "bg-red-200 border-red-400 text-black font-semibold";
                          } else {
                            btnClass = "bg-white border-gray-200 text-gray-400 opacity-60";
                          }
                        }

                        return (
                          <button
                            key={option.id}
                            disabled={isAnswered}
                            onClick={() => handleOptionClick(option)}
                            className={`w-full p-4 rounded-md border text-center text-sm font-medium transition-all focus:outline-none ${btnClass}`}
                          >
                            {option.native[nativeLocale]}
                          </button>
                        );
                      } else {
                        // Этап 2: Ответы на немецком языке (сохраняем цветовое кодирование фонов)
                        const isNoun = option.tags?.includes("noun");

                        // Цвета кнопок по умолчанию
                        let btnClass = "bg-white border-gray-300 text-gray-900 hover:bg-gray-50 shadow-sm";
                        let textMainClass = "text-gray-900 font-bold";
                        let textSubClass = "text-gray-500";
                        let iconClass = "text-gray-400";

                        if (isNoun) {
                          if (option.tags?.includes("maskulin")) {
                            btnClass = "bg-blue-500 border-blue-600 text-black shadow-sm";
                            textMainClass = "text-black font-extrabold";
                            textSubClass = "text-gray-900 font-semibold";
                            iconClass = "text-black";
                          } else if (option.tags?.includes("feminin")) {
                            btnClass = "bg-red-500 border-red-600 text-black shadow-sm";
                            textMainClass = "text-black font-extrabold";
                            textSubClass = "text-gray-900 font-semibold";
                            iconClass = "text-black";
                          } else if (option.tags?.includes("neutrum")) {
                            btnClass = "bg-green-500 border-green-600 text-black shadow-sm";
                            textMainClass = "text-black font-extrabold";
                            textSubClass = "text-gray-900 font-semibold";
                            iconClass = "text-black";
                          }
                        }

                        // Логика подсветки при ответе
                        if (isAnswered) {
                          if (isCorrect) {
                            btnClass = "bg-green-200 border-green-400 text-black font-bold";
                            textMainClass = "text-black font-extrabold";
                            textSubClass = "text-green-800 font-semibold";
                            iconClass = "text-green-800";
                          } else if (isSelected) {
                            btnClass = "bg-red-200 border-red-400 text-black font-bold";
                            textMainClass = "text-black font-extrabold";
                            textSubClass = "text-red-800 font-semibold";
                            iconClass = "text-red-800";
                          } else {
                            btnClass = `${btnClass} opacity-40`;
                          }
                        }

                        return (
                          <div
                            key={option.id}
                            onClick={() => !isAnswered && handleOptionClick(option)}
                            className={`w-full p-4 rounded-md border flex items-center justify-between transition-all ${
                              !isAnswered ? "cursor-pointer" : ""
                            } ${btnClass}`}
                          >
                            <div className="flex-1 flex flex-col items-center justify-center space-y-1">
                              <div className="flex flex-wrap justify-center items-baseline gap-1">
                                <span className={`text-base ${textMainClass}`}>
                                  {option.target_clean}
                                </span>
                                {option.plural_form && (
                                  <span className={`text-xs ${textSubClass} flex items-center gap-0.5`}>
                                    <PluralIcon className={iconClass} /> {option.plural_form}
                                  </span>
                                )}
                              </div>
                              {option.secondary_info && (
                                <span className={`text-xs ${textSubClass} font-mono italic`}>
                                  {option.secondary_info}
                                </span>
                              )}
                            </div>
                            <div className="ml-2 flex-shrink-0">
                              <AudioButton id={option.id} autoPlay={false} />
                            </div>
                          </div>
                        );
                      }
                    })}
                  </div>

                  {/* Кнопка ручного перехода в случае ошибки */}
                  {isAnswered && selectedOption !== currentWordPassive.id && (
                    <div className="flex justify-center pt-2">
                      <button
                        onClick={() => handleNextWord(false)}
                        className="w-full sm:w-auto px-6 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-gray-955 text-sm font-bold rounded shadow transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500 cursor-pointer"
                      >
                        {dict.buttons.next}
                      </button>
                    </div>
                  )}

                  {/* Прогресс-бар внизу страницы */}
                  <div className="space-y-2 pt-6">
                    <div className="flex justify-between text-xs text-gray-600 font-medium">
                      <span>{dict.trainer.wordsLearned}: {completedCount} {uiLocale === "ru" ? "из" : "de"} {vocabulary.length}</span>
                      <span>{dict.trainer.wordsRemaining}: {drillQueue.length}</span>
                    </div>
                    <div className="w-full bg-gray-300 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-yellow-400 h-2.5 rounded-full transition-all duration-300"
                        style={{ width: `${progressPassive}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );

            case TrainerState.DRILL_LISTEN_PASSIVE:
              if (listenQueue.length === 0) return null;
              const currentWordListen = listenQueue[0];
              const progressListen = (listenCompletedCount / vocabulary.length) * 100;

              return (
                <div className="space-y-8 max-w-xl mx-auto py-4">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <h2 className="text-xs font-bold text-yellow-600 tracking-wide uppercase">
                        {dict.trainer.listenTitle} (DE ➔ {nativeLocale.toUpperCase()})
                      </h2>
                      <span className="text-xs font-semibold bg-gray-300 text-gray-800 px-2 py-0.5 rounded">
                        {dict.trainer.listenInstruction}
                      </span>
                    </div>
                    {/* Зона вопроса: Крупная, визуально акцентированная кнопка AudioButton */}
                    <div className="flex flex-col items-center justify-center py-8 space-y-4">
                      <AudioButton id={currentWordListen.id} autoPlay={true} size="lg" />
                      <span className="text-sm text-gray-500 italic">{dict.trainer.listenHint}</span>
                    </div>
                  </div>

                  {/* Зона ответа: Сетка из 4 карточек с вариантами перевода */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {listenOptions.map((option) => {
                      const isSelected = listenSelectedOption === option.id;
                      const isCorrect = option.id === currentWordListen.id;

                      let btnClass =
                        "bg-white border-gray-300 text-gray-900 hover:bg-gray-50 shadow-sm";

                      if (listenIsAnswered) {
                        if (isCorrect) {
                          btnClass = "bg-green-200 border-green-400 text-black font-semibold";
                        } else if (isSelected) {
                          btnClass = "bg-red-200 border-red-400 text-black font-semibold";
                        } else {
                          btnClass = "bg-white border-gray-200 text-gray-400 opacity-60";
                        }
                      }

                      return (
                        <button
                          key={option.id}
                          disabled={listenIsAnswered}
                          onClick={() => handleListenOptionClick(option)}
                          className={`w-full p-4 rounded-md border text-center text-sm font-medium transition-all focus:outline-none ${
                            !listenIsAnswered ? "cursor-pointer" : ""
                          } ${btnClass}`}
                        >
                          {option.native[nativeLocale]}
                        </button>
                      );
                    })}
                  </div>

                  {/* Кнопка «Далее» появляется после ответа */}
                  {listenIsAnswered && (
                    <div className="flex justify-center pt-2">
                      <button
                        onClick={() => {
                          const wasCorrect = listenSelectedOption === currentWordListen.id;
                          handleListenNextWord(wasCorrect);
                        }}
                        className="w-full sm:w-auto px-8 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-gray-955 text-sm font-bold rounded shadow transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500 cursor-pointer"
                      >
                        {dict.buttons.next}
                      </button>
                    </div>
                  )}

                  {/* Прогресс-бар внизу страницы */}
                  <div className="space-y-2 pt-6">
                    <div className="flex justify-between text-xs text-gray-600 font-medium">
                      <span>{dict.trainer.wordsLearned}: {listenCompletedCount} {uiLocale === "ru" ? "из" : "de"} {vocabulary.length}</span>
                      <span>{dict.trainer.wordsRemaining}: {listenQueue.length}</span>
                    </div>
                    <div className="w-full bg-gray-350 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-yellow-400 h-2.5 rounded-full transition-all duration-300"
                        style={{ width: `${progressListen}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );

            case TrainerState.DRILL_ACTIVE:
              if (activeQueue.length === 0) return null;
              const currentWordActive = activeQueue[0];
              const progressActive = (activeCompletedCount / vocabulary.length) * 100;

              // Динамические стили для поля ввода
              let inputClass =
                "w-full px-4 py-3 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-yellow-400 transition-colors shadow-sm";

              if (activeIsAnswered) {
                if (activeIsCorrect) {
                  inputClass =
                    "w-full px-4 py-3 border border-green-500 bg-green-50 text-green-900 rounded-md focus:outline-none shadow-sm font-semibold";
                } else {
                  inputClass =
                    "w-full px-4 py-3 border border-red-500 bg-red-50 text-red-900 rounded-md focus:outline-none shadow-sm font-semibold";
                }
              }

              return (
                <div className="space-y-6 max-w-xl mx-auto py-4">
                  <div className="text-center space-y-2">
                    <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
                      {dict.trainer.activeTitle}
                    </h2>
                    <div className="text-3xl font-extrabold text-gray-900 py-4">
                      {currentWordActive.native[nativeLocale]}
                    </div>
                  </div>

                  {/* Форма ввода ответа */}
                  <form onSubmit={handleActiveSubmit} className="space-y-4">
                    <div className="relative">
                      <input
                        ref={inputRef}
                        type="text"
                        disabled={activeIsAnswered}
                        value={activeInput}
                        onChange={(e) => setActiveInput(e.target.value)}
                        placeholder={dict.trainer.activePlaceholder}
                        className={inputClass}
                        autoComplete="off"
                        autoCapitalize="off"
                        autoCorrect="off"
                        spellCheck="false"
                      />
                    </div>

                    {/* Десктопная панель UmlautBar */}
                    <div className="hidden md:flex justify-center gap-2 mt-4 bg-gray-200 p-2.5 rounded border border-gray-300">
                      {["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"].map((char) => (
                        <button
                          key={char}
                          type="button"
                          disabled={activeIsAnswered}
                          onClick={() => insertUmlaut(char)}
                          className="px-3.5 py-2 bg-gray-100 border border-gray-350 text-black font-semibold rounded hover:bg-gray-200 focus:outline-none text-sm transition-colors cursor-pointer"
                        >
                          {char}
                        </button>
                      ))}
                    </div>

                    {/* Кнопка отправки формы (когда не отвечено) */}
                    {!activeIsAnswered && (
                      <button
                        type="submit"
                        disabled={!activeInput.trim()}
                        className="w-full py-2.5 bg-yellow-400 hover:bg-yellow-500 disabled:opacity-50 text-gray-955 text-sm font-bold rounded shadow transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500 cursor-pointer"
                      >
                        {dict.buttons.check}
                      </button>
                    )}
                  </form>

                  {/* Обработка обратной связи при ошибке */}
                  {activeIsAnswered && (
                    <div className="space-y-4 pt-2">
                      {!activeIsCorrect ? (
                        <div className="p-4 bg-red-100 border border-red-200 rounded text-red-900 text-sm flex items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div>{dict.trainer.activeIncorrect}:</div>
                            <div className="font-mono font-extrabold text-base">
                              {currentWordActive.target_clean}
                            </div>
                          </div>
                          <div className="flex-shrink-0">
                            <AudioButton id={currentWordActive.id} autoPlay={true} />
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 bg-green-100 border border-green-200 rounded text-green-955 text-sm font-semibold flex items-center justify-between gap-4">
                          <span>{dict.trainer.activeCorrect}: <span className="font-bold">{currentWordActive.target_clean}</span></span>
                          <div className="flex-shrink-0">
                            <AudioButton id={currentWordActive.id} autoPlay={true} />
                          </div>
                        </div>
                      )}

                      {!activeIsCorrect && (
                        <div className="flex justify-center">
                          <button
                            onClick={() => handleActiveNext(false)}
                            className="w-full sm:w-auto px-6 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-gray-955 text-sm font-bold rounded shadow transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500 cursor-pointer"
                          >
                            {dict.buttons.understand}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Прогресс-бар активной тренировки */}
                  <div className="space-y-2 pt-6 border-t border-gray-300">
                    <div className="flex justify-between text-xs text-gray-600 font-medium">
                      <span>{dict.trainer.wordsLearned}: {activeCompletedCount} {uiLocale === "ru" ? "из" : "de"} {vocabulary.length}</span>
                      <span>{dict.trainer.wordsRemaining}: {activeQueue.length}</span>
                    </div>
                    <div className="w-full bg-gray-300 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-yellow-400 h-2.5 rounded-full transition-all duration-300"
                        style={{ width: `${progressActive}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );

            case TrainerState.THEORY_GRAMMAR:
              return (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 mb-2">
                      {dict.trainer.grammarTitle}
                    </h2>
                    <p className="text-sm text-gray-600">
                      {dict.trainer.grammarSubtitle}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {grammar.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 bg-white border border-gray-300 shadow-sm space-y-3"
                        style={{ borderRadius: "4px" }}
                      >
                        {/* Теги / Ярлыки структуры */}
                        {item.tags && item.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.tags.map((tag) => (
                              <span
                                key={tag}
                                className="px-2 py-0.5 bg-gray-200 border border-gray-300 text-gray-700 text-[10px] font-bold tracking-wider uppercase animate-none"
                                style={{ borderRadius: "4px" }}
                              >
                                {tag.replace("_", " ")}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Оригинальное предложение */}
                        <div className="text-base font-semibold text-gray-900">
                          {item.target_sentence_clean}
                        </div>

                        {/* Синтаксические блоки (таблетки) */}
                        {item.sentence_blocks && item.sentence_blocks.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {item.sentence_blocks.map((block, idx) => (
                              <div
                                key={idx}
                                className="px-3 py-1.5 bg-gray-100 border border-gray-200 text-gray-900 text-sm font-semibold"
                                style={{ borderRadius: "4px" }}
                              >
                                {block}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Перевод предложения */}
                        <div className="text-sm text-gray-700 pt-1">
                          {item.native[nativeLocale]}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-gray-300 flex justify-end">
                    <button
                      onClick={() => transitionTo(TrainerState.DRILL_ARTICLE_DECLENSION)}
                      className="w-full sm:w-auto px-6 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-gray-955 text-sm font-bold rounded shadow transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500 cursor-pointer"
                    >
                      {dict.buttons.goToPractice}
                    </button>
                  </div>
                </div>
              );

            case TrainerState.DRILL_ARTICLE_DECLENSION:
              if (articleQueue.length === 0) return null;
              const currentArticleDrill = articleQueue[0];
              const totalArticlesCount = (moduleData.content as any).article_drills?.length || 4;
              const progressArticle = (articleCompletedCount / totalArticlesCount) * 100;

              return (
                <div className="space-y-8 max-w-xl mx-auto py-4">
                  <div className="text-center space-y-2">
                    <h2 className="text-xs font-bold text-yellow-600 tracking-wide uppercase">
                      {dict.trainer.articleTitle}
                    </h2>
                    <p className="text-sm text-gray-500">
                      {dict.trainer.articleSubtitle}
                    </p>
                  </div>

                  {/* Зона контекста: Предложение с пропуском */}
                  <div className="p-6 bg-white border border-gray-300 rounded shadow-sm flex flex-wrap items-center justify-center gap-x-2 gap-y-3 text-lg font-semibold text-gray-900">
                    <span>{currentArticleDrill.sentence_before}</span>
                    
                    <span
                      className={`inline-flex items-center justify-center px-4 py-1.5 min-w-[70px] min-h-[38px] text-center border rounded transition-all select-none ${
                        articleIsCorrect
                          ? "bg-green-100 border-green-500 text-green-800 font-extrabold"
                          : "bg-gray-100 border-dashed border-gray-400 text-gray-400 font-normal"
                      }`}
                      style={{ borderRadius: "4px" }}
                    >
                      {articleIsCorrect ? currentArticleDrill.correct_answer : "___"}
                    </span>
                    
                    <span>{currentArticleDrill.sentence_after}</span>
                  </div>

                  {/* Зона обратной связи: Грамматическое объяснение */}
                  <div className="min-h-[60px] flex items-center justify-center">
                    {articleIsCorrect && (
                      <div
                        className="px-4 py-3 bg-green-50 border border-green-200 text-green-900 text-sm font-semibold flex items-center gap-2"
                        style={{ borderRadius: "4px" }}
                      >
                        <svg className="w-5 h-5 text-green-700 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>
                          {dict.trainer.articleCorrectExplanation}: <span className="font-bold">{currentArticleDrill.explanation[nativeLocale]}</span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Зона выбора: Таблетки вариантов */}
                  <div className="flex flex-wrap justify-center gap-3">
                    {currentArticleDrill.options.map((option) => {
                      const isWrong = articleWrongOption === option;
                      const isSelected = articleIsCorrect && currentArticleDrill.correct_answer === option;

                      let pillClass =
                        "px-4 py-2 bg-gray-100 border border-gray-300 text-gray-900 text-sm font-semibold hover:bg-gray-200 hover:border-gray-400 active:scale-95 transition-all cursor-pointer select-none shadow-sm";

                      if (isSelected) {
                        pillClass = "px-4 py-2 bg-green-200 border-green-400 text-green-900 text-sm font-bold cursor-not-allowed shadow-sm";
                      } else if (isWrong) {
                        pillClass = "px-4 py-2 bg-red-200 border-red-400 text-red-900 text-sm font-bold animate-shake shadow-sm";
                      } else if (articleIsCorrect) {
                        pillClass = "px-4 py-2 bg-gray-50 border-gray-200 text-gray-450 text-sm font-medium opacity-50 cursor-not-allowed shadow-none";
                      }

                      return (
                        <button
                          key={option}
                          disabled={articleIsCorrect}
                          onClick={() => handleArticleOptionClick(option)}
                          className={pillClass}
                          style={{ borderRadius: "4px" }}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>

                  {/* Кнопка Далее */}
                  {articleIsCorrect && (
                    <div className="flex justify-center pt-2">
                      <button
                        onClick={handleArticleNext}
                        className="w-full sm:w-auto px-8 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-gray-955 text-sm font-bold rounded shadow transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500 cursor-pointer"
                      >
                        {dict.buttons.next}
                      </button>
                    </div>
                  )}

                  {/* Прогресс-бар */}
                  <div className="space-y-2 pt-6 border-t border-gray-300">
                    <div className="flex justify-between text-xs text-gray-650 font-medium">
                      <span>{uiLocale === "ru" ? "Выполнено предложений" : "Phrases complétées"}: {articleCompletedCount} {uiLocale === "ru" ? "из" : "de"} {totalArticlesCount}</span>
                      <span>{dict.trainer.wordsRemaining}: {articleQueue.length}</span>
                    </div>
                    <div className="w-full bg-gray-300 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-yellow-400 h-2.5 rounded-full transition-all duration-300"
                        style={{ width: `${progressArticle}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );

            case TrainerState.DRILL_GRAMMAR:
              if (grammarQueue.length === 0) return null;
              const currentGrammar = grammarQueue[0];
              const progressGrammar = (grammarCompletedCount / grammar.length) * 100;

              return (
                <div className="space-y-6 py-2">
                  <div className="text-center space-y-2">
                    <h2 className="text-xs font-bold text-yellow-600 tracking-wide uppercase">
                      {dict.trainer.grammarPracticeTitle}
                    </h2>
                    <div
                      className="text-lg font-bold text-gray-900 px-4 py-3 bg-white border border-gray-300 shadow-sm"
                      style={{ borderRadius: "4px" }}
                    >
                      {currentGrammar.native[nativeLocale]}
                    </div>
                  </div>

                  {/* Рабочая область сборки предложения */}
                  <div className="space-y-2 text-left">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {dict.trainer.grammarWorkspaceHeader}
                    </div>
                    <div
                      className={`min-h-[70px] p-4 bg-gray-50 border-2 border-dashed flex flex-wrap gap-2 items-center transition-all ${
                        grammarIsAnswered
                          ? grammarIsCorrect
                            ? "border-green-500 bg-green-50/70"
                            : "border-red-500 bg-red-50/70"
                          : "border-gray-300 hover:border-gray-400"
                      }`}
                      style={{ borderRadius: "4px" }}
                    >
                      {assembledBlocks.length === 0 ? (
                        <span className="text-sm text-gray-400 italic">
                          {dict.trainer.grammarWorkspacePlaceholder}
                        </span>
                      ) : (
                        assembledBlocks.map((block) => (
                          <button
                            key={block.id}
                            type="button"
                            onClick={() => handleBlockClickInWorkspace(block)}
                            disabled={grammarIsAnswered && grammarIsCorrect}
                            className="px-3 py-1.5 bg-white border border-gray-300 text-gray-900 text-sm font-semibold hover:bg-gray-100 hover:border-gray-400 active:scale-95 transition-all cursor-pointer shadow-sm select-none"
                            style={{ borderRadius: "4px" }}
                          >
                            {block.text}
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Банк доступных блоков */}
                  <div className="space-y-2 text-left">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {dict.trainer.grammarBankHeader}
                    </div>
                    <div
                      className="p-4 bg-white border border-gray-300 rounded flex flex-wrap gap-2 min-h-[70px] items-center"
                      style={{ borderRadius: "4px" }}
                    >
                      {grammarBank.length === 0 && assembledBlocks.length > 0 ? (
                        <span className="text-sm text-gray-400 italic">
                          {dict.trainer.grammarBankAllAssembled}
                        </span>
                      ) : grammarBank.length === 0 ? (
                        <span className="text-sm text-gray-400 italic">
                          {dict.trainer.grammarBankEmpty}
                        </span>
                      ) : (
                        grammarBank.map((block) => (
                          <button
                            key={block.id}
                            type="button"
                            onClick={() => handleBlockClickInBank(block)}
                            disabled={grammarIsAnswered && grammarIsCorrect}
                            className="px-3 py-1.5 bg-gray-100 border border-gray-200 text-gray-900 text-sm font-semibold hover:bg-gray-200 hover:border-gray-400 active:scale-95 transition-all cursor-pointer shadow-sm select-none"
                            style={{ borderRadius: "4px" }}
                          >
                            {block.text}
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Результаты проверки и кнопки */}
                  <div className="pt-2 flex flex-col items-center justify-center space-y-4">
                    {grammarIsAnswered && (
                      <div
                        className={`flex items-center gap-2 px-4 py-2 border text-sm font-bold ${
                          grammarIsCorrect
                            ? "bg-green-100 border-green-300 text-green-800"
                            : "bg-red-100 border-red-300 text-red-800"
                        }`}
                        style={{ borderRadius: "4px" }}
                      >
                        {grammarIsCorrect ? (
                          <>
                            <svg className="w-5 h-5 text-green-700" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                            </svg>
                            <span>{dict.trainer.grammarSuccess}</span>
                          </>
                        ) : (
                          <>
                            <svg className="w-5 h-5 text-red-700" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            <span>{dict.trainer.grammarError}</span>
                          </>
                        )}
                      </div>
                    )}

                    <div className="flex gap-4 w-full justify-center">
                      {grammarIsAnswered && !grammarIsCorrect && (
                        <button
                          onClick={handleResetCurrentGrammar}
                          className="w-full sm:w-auto px-6 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-800 text-sm font-bold rounded shadow transition-colors cursor-pointer"
                          style={{ borderRadius: "4px" }}
                        >
                          {dict.buttons.reset}
                        </button>
                      )}

                      {(!grammarIsAnswered || !grammarIsCorrect) && (
                        <button
                          onClick={handleCheckGrammar}
                          disabled={assembledBlocks.length === 0}
                          className="w-full sm:w-auto px-6 py-2.5 bg-yellow-400 hover:bg-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed text-gray-955 text-sm font-bold rounded shadow transition-colors cursor-pointer"
                          style={{ borderRadius: "4px" }}
                        >
                          {dict.buttons.check}
                        </button>
                      )}

                      {grammarIsAnswered && grammarIsCorrect && (
                        <button
                          onClick={handleNextGrammar}
                          className="w-full sm:w-auto px-8 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-gray-955 text-sm font-bold rounded shadow transition-colors cursor-pointer"
                          style={{ borderRadius: "4px" }}
                        >
                          {dict.buttons.next}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Прогресс-бар внизу страницы */}
                  <div className="space-y-2 pt-6 border-t border-gray-300 text-left">
                    <div className="flex justify-between text-xs text-gray-600 font-medium">
                      <span>{dict.trainer.sentencesDone}: {grammarCompletedCount} {uiLocale === "ru" ? "из" : "de"} {grammar.length}</span>
                      <span>{dict.trainer.wordsRemaining}: {grammarQueue.length}</span>
                    </div>
                    <div className="w-full bg-gray-300 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-yellow-400 h-2.5 rounded-full transition-all duration-300"
                        style={{ width: `${progressGrammar}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );

            case TrainerState.COMPLETED:
              return (
                <div className="space-y-6 text-center py-8">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                    <svg
                      className="w-8 h-8 text-green-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="3"
                        d="M5 13l4 4L19 7"
                      ></path>
                    </svg>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-2xl font-extrabold text-gray-900">
                      {dict.trainer.completedTitle}
                    </h2>
                    <p className="text-sm text-gray-600 max-w-sm mx-auto">
                      {dict.trainer.completedSubtitle}
                    </p>
                  </div>

                  <div className="pt-4 flex justify-center">
                    <button
                      onClick={handleReset}
                      className="w-full sm:w-auto px-6 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-gray-955 text-sm font-bold rounded shadow transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500 cursor-pointer"
                    >
                      {dict.buttons.startAgain}
                    </button>
                  </div>
                </div>
              );

            default:
              return (
                <div className="text-center py-6 text-red-500">
                  {uiLocale === "ru" ? "Неизвестное состояние тренажера." : "État de l'entraîneur inconnu."}
                </div>
              );
          }
        })()}
      </div>
    </div>
  );
}
