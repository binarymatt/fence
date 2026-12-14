import React, { useEffect } from "react";
type TitleContextProps = {
  title: string;
  setTitle: (title: string) => void;
};
const TitleContext = React.createContext<TitleContextProps>({
  title: "",
  setTitle: (title) => { },
});

export function useTitle() {
  const context = React.useContext(TitleContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }
  return context;
}
export function useTitleEffect(title: string) {
  const context = React.useContext(TitleContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }
  useEffect(() => {
    context.setTitle(title);
  }, [title]);
}

export function TitleProvider({ children }: React.ComponentProps<"div">) {
  const [title, setTitle] = React.useState("");
  const contextValue = {
    title,
    setTitle,
  };
  return (
    <TitleContext.Provider value={contextValue}>
      {children}
    </TitleContext.Provider>
  );
}
