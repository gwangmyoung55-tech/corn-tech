"use client";
import { useEffect, useRef } from "react";

/** 검색창. '/' 키를 누르면 어디서든 검색창으로 이동 */
export function SearchBar({ defaultValue, placeholder, children }: {
  defaultValue?: string; placeholder: string; children?: React.ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // PC에서만 자동으로 검색창에 커서 (스마트폰은 키보드가 튀어나와 불편)
    if (window.matchMedia("(min-width: 768px)").matches) ref.current?.focus();
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        e.preventDefault();
        ref.current?.focus();
        ref.current?.select();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  return (
    <form className="mb-3 flex flex-wrap gap-2" role="search">
      <input ref={ref} name="q" defaultValue={defaultValue} placeholder={placeholder} 
        className="input basis-full sm:max-w-md sm:flex-1 sm:basis-auto" />
      {children}
      <button className="btn-secondary">검색</button>
    </form>
  );
}
