export function getFingerprint() {
  if (typeof window === "undefined") return null;
  
  let fp = localStorage.getItem("device_fp");
  
  if (!fp) {
    let base: string;
    
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      base = crypto.randomUUID();
    } else {
      // Fallback for browsers without crypto.randomUUID()
      base = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
        /[xy]/g,
        (c) => {
          const r = Math.random() * 16 | 0;
          const v = c === "x" ? r : (r & 0x3 | 0x8);
          return v.toString(16);
        }
      );
    }
    
    fp = base;
    
    localStorage.setItem("device_fp", fp);
  
  }
  
  return fp;
}