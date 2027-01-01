// The settings page: the five cards (theme, lighting, clipboard filters,
// advanced, danger zone) in a scroll column. A press anywhere off the
// shortcut recorder ends its recording — the recorder's bookkeeping lives
// with the advanced card, which exports the press handler the column wears.
//
// The window's view state (`win`) is a prop: the two cards that raise a
// confirmation (filters, danger zone) write this window's own state.
import { View, Scroll } from "nsh";
import type { WindowView } from "../../../state";
import { ThemeCard } from "./theme-card";
import { LightingCard } from "./lighting-card";
import { FiltersCard } from "./filters-card";
import { AdvancedCard, pressOffRecorder } from "./advanced-card";
import { DangerCard } from "./danger-card";

export interface SettingsPageProps {
  /** The window's view state (this page's own window). */
  win: WindowView;
}

export function SettingsPage(props: SettingsPageProps) {
  const win = props.win;
  return (
    <Scroll
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        paddingTop: 4,
        paddingBottom: 8,
      }}
    >
      {/* a press anywhere off the recorder ends its recording */}
      <View
        style={{ flexDirection: "column" }}
        onPress={(e) => pressOffRecorder(e)}
      >
        <ThemeCard />
        <LightingCard />
        <FiltersCard win={win} />
        <AdvancedCard />
        <DangerCard win={win} />
      </View>
    </Scroll>
  );
}
