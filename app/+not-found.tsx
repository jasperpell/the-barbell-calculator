// template
import { Link, Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { t } from "@/lib/i18n";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: t("oops") }} />
      <View style={styles.container}>
        <Text style={styles.title}>{t("screenDoesNotExist")}</Text>

        <Link href="/" style={styles.link}>
          <Text style={styles.linkText}>{t("goToHomeScreen")}</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
  },
  link: {
    marginTop: 15,
    paddingVertical: 15,
  },
  linkText: {
    fontSize: 14,
    color: "#2e78b7",
  },
});
