// The theme selector's card: one swatch per palette colour, the picked one
// ringed. Each swatch is the colour's light and dark gradient half, with the
// mode's icon in the ink that reads on it.
import { Text, View } from "nsh";
import { app } from "../../../state";
import { colors, inkOn, swatchStyle } from "../../../utils/themes";
import { titleCase } from "../../../utils/format";
import { MaterialIcon } from "../../../components/material-icon";
import { Hint } from "../../../components/hint";
import { CARD_CLASS, patchSettings } from "./parts";

export function ThemeCard() {
  return (
    <View class={CARD_CLASS} style={{ flexDirection: "column" }}>
      <Text style={{ marginBottom: 4 }}>Select Theme</Text>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          width: "100%",
          cursor: "pointer",
        }}
      >
        <Each of={colors}>
          {(color) => (
            <View
              class={`w-[180px] h-[100px] rounded-lg flex flex-row overflow-hidden cursor-pointer ${
                app.shared.selectedColor === color().name
                  ? "border-white border-2 border-solid"
                  : ""
              }`}
              tooltip={<Hint text={`${titleCase(color().name)} theme`} />}
              onPress={() => patchSettings({ color: color().name })}
            >
              <View
                class="w-1/2 h-full flex items-center"
                style={swatchStyle(color().name, "light")}
              >
                <MaterialIcon
                  name="light_mode"
                  class="block mx-auto scale-150"
                  style={{ color: inkOn(color().name, "light") }}
                />
              </View>
              <View
                class="w-1/2 h-full flex items-center"
                style={swatchStyle(color().name, "dark")}
              >
                <MaterialIcon
                  name="dark_mode"
                  class="block mx-auto scale-150"
                  style={{ color: inkOn(color().name, "dark") }}
                />
              </View>
            </View>
          )}
        </Each>
      </View>
    </View>
  );
}
