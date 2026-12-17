"use client";

import { Component, type ReactNode } from "react";

/** If a browser can't run WebGL, drop the 3D and leave the page's text and links working. */
export class Guard extends Component<{ children: ReactNode; fallback?: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
