"use client";
import React, { useContext } from "react";
import Sidebar from "./layout/vertical/sidebar/Sidebar";
import Header from "./layout/vertical/header/Header";
import { Customizer } from "./layout/shared/customizer/Customizer";
import { CustomizerContext } from "@/app/context/customizerContext";
import Logo from "./layout/shared/logo/Logo";
import { QueryNavigationProvider } from "@/app/context/queryNavigation";

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { activeLayout, isLayout, isCollapse } = useContext(CustomizerContext);

  return (
    <QueryNavigationProvider>
    <div className="flex w-full min-h-screen">
      {isCollapse == "mini-sidebar" ? (
        <div className="hidden xl:flex fixed start-4 top-5 items-center gap-3">
          <Logo size={40} />{" "}
        </div>
      ) : null}
      {/* min-w-0: wide content (tables) scrolls in its card instead of widening the page */}
      <div className="page-wrapper flex w-full min-w-0">
        {/* Header/sidebar */}
        {activeLayout == "vertical" ? <Sidebar /> : null}
        <div className="body-wrapper w-full min-w-0 bg-lightgray dark:bg-dark">
          {/* Top Header  */}
          {activeLayout == "horizontal" ? (
            <Header layoutType="horizontal" />
          ) : (
            <Header layoutType="vertical" />
          )}

          {/* Body Content  */}
          <div
            className={` ${
              isLayout == "full"
                ? "w-full py-4 md:px-5 px-3"
                : "container mx-auto py-4 px-3"
            } ${activeLayout == "horizontal" ? "xl:mt-3" : ""}
            `}
          >
            {children}
          </div>
          <Customizer />
        </div>
      </div>
    </div>
    </QueryNavigationProvider>
  );
}
