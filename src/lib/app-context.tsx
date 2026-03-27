import React, { createContext, useContext, useState } from "react";
import { Role, AIModel } from "./types";

interface AppContextType {
  activeRole: Role;
  activeModel: AIModel;
  setActiveRole: (role: Role) => void;
  setActiveModel: (model: AIModel) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeRole, setActiveRole] = useState<Role>("relationship_manager");
  const [activeModel, setActiveModel] = useState<AIModel>("gpt-4o");

  return (
    <AppContext.Provider value={{ activeRole, activeModel, setActiveRole, setActiveModel }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppProvider");
  return ctx;
};
