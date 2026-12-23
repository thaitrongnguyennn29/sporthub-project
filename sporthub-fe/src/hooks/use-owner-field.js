import { createContext, useContext } from "react";

export const OwnerFieldContext = createContext(null);

export function useOwnerField() {
  const context = useContext(OwnerFieldContext);
  if (!context) {
    throw new Error("useOwnerField phải được sử dụng bên trong OwnerFieldProvider");
  }
  return context;
}