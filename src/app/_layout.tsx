import "../global.css";
import { View } from "react-native";
import { Stack } from "expo-router";
import { LayananFstGlobalBridge } from "../components/layananFst/LayananFstBackgroundSyncer";
import { GitHubStarModal } from "../components/ui/GitHubStarModal";

export default function RootLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      <LayananFstGlobalBridge />
      <GitHubStarModal />
    </View>
  );
}
