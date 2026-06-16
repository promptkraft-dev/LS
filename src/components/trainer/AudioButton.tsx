import React, { useState, useRef, useEffect } from "react";

interface AudioButtonProps {
  id: string;
  autoPlay?: boolean;
  size?: "sm" | "lg";
}

export default function AudioButton({
  id,
  autoPlay = false,
  size = "sm",
}: AudioButtonProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const playAudio = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation(); // Предотвращаем срабатывание клика по всей карточке
      e.preventDefault();
    }

    if (isPlaying) {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch((err) => console.log("Audio play error:", err));
      }
      return;
    }

    setIsPlaying(true);
    const audio = new Audio(`/api/audio/${id}`);
    audioRef.current = audio;
    audio.onended = () => setIsPlaying(false);
    audio.onerror = () => setIsPlaying(false);
    audio.play().catch((err) => {
      console.log("Audio play error:", err);
      setIsPlaying(false);
    });
  };

  useEffect(() => {
    if (autoPlay && id) {
      const timer = setTimeout(() => {
        setIsPlaying(true);
        const audio = new Audio(`/api/audio/${id}`);
        audioRef.current = audio;
        audio.onended = () => setIsPlaying(false);
        audio.onerror = () => setIsPlaying(false);
        audio.play().catch((err) => {
          console.log("Audio autoplay error:", err);
          setIsPlaying(false);
        });
      }, 150); // Небольшая задержка для надежной инициализации в браузере

      return () => {
        clearTimeout(timer);
        if (audioRef.current) {
          audioRef.current.pause();
        }
      };
    }
  }, [id, autoPlay]);

  return (
    <button
      onClick={playAudio}
      type="button"
      title="Воспроизвести произношение"
      className={`rounded-full border border-gray-300 bg-white hover:bg-gray-50 active:scale-95 transition-all flex items-center justify-center cursor-pointer shadow-sm ${
        size === "lg" ? "p-5 border-2 hover:border-gray-400" : "p-1.5"
      } ${isPlaying ? "border-yellow-400 bg-yellow-100/50" : ""}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill={isPlaying ? "#FFFF00" : "none"}
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="1"
        className={`transition-colors ${
          size === "lg" ? "w-10 h-10" : "w-4 h-4"
        } ${isPlaying ? "text-gray-950" : "text-gray-600 hover:text-gray-900"}`}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z"
        />
      </svg>
    </button>
  );
}
