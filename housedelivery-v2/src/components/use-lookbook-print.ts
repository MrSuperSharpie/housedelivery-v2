"use client";

import { useCallback, useRef, useState } from "react";

import { waitForPrintImages } from "@/lib/pdf/print-images";

const printErrorMessage =
  "Some Look Book images could not load. Check your connection and try downloading again.";

export function useLookBookPrint() {
  const inFlight = useRef(false);
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);
  const [printError, setPrintError] = useState("");

  const printLookBook = useCallback(async () => {
    if (inFlight.current) return false;
    inFlight.current = true;
    setIsPreparingPrint(true);
    setPrintError("");

    try {
      await waitForPrintImages();
      window.print();
      return true;
    } catch {
      setPrintError(printErrorMessage);
      return false;
    } finally {
      inFlight.current = false;
      setIsPreparingPrint(false);
    }
  }, []);

  return { printLookBook, isPreparingPrint, printError };
}
