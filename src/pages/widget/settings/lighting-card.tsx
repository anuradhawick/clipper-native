// The lighting selector's card: light / system / dark, each a clipper-bg
// tile with the mode's icon, the picked one ringed.
import { Text, View } from "nsh";
import { app } from "../../../state";
import { clipperBgStyle } from "../../../utils/themes";
import { Icon } from "nsh-icon";
import { Monitor, Moon, Sun } from "nsh-icon-lucide";
import { Hint } from "../../../components/hint";
import { CARD_CLASS, patchSettings } from "./parts";

export function LightingCard() {
  return (
    <View class={CARD_CLASS} style={{ flexDirection: "column" }}>
      <Text style={{ marginBottom: 4 }}>Select Lighting</Text>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          width: "100%",
          gap: 4,
        }}
      >
        {(
          [
            { value: "light", tooltip: "Light theme", icon: Sun },
            {
              value: "system",
              tooltip: "System default",
              icon: Monitor,
            },
            { value: "dark", tooltip: "Dark theme", icon: Moon },
          ] as const
        ).map((option) => (
          <View
            class={`h-[100px] rounded-lg flex flex-row overflow-hidden cursor-pointer ${
              app.shared.settings.lighting === option.value
                ? "border-white border-2 border-solid"
                : ""
            }`}
            style={{
              width: "30%",
              ...clipperBgStyle(),
            }}
            tooltip={<Hint text={option.tooltip} />}
            onPress={() => patchSettings({ lighting: option.value })}
          >
            <View class="w-full h-full flex items-center">
              <Icon
                icon={option.icon}
                size={24}
                class="block mx-auto scale-150"
              />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
