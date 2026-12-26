import { Stack } from "expo-router";
import { StyleSheet, Text } from "react-native";

import { LegendList } from "@legendapp/list/react-native";

const ROWS = Array.from({ length: 40 }, (_, i) => `Row ${i}`);

export default function InsetAdjustment() {
    return (
        <>
            <Stack.Screen options={{ headerBlurEffect: "regular", headerTransparent: true }} />
            <LegendList
                contentInsetAdjustmentBehavior="automatic"
                data={ROWS}
                estimatedItemSize={56}
                keyExtractor={(item) => item}
                renderItem={({ item }) => <Text style={styles.row}>{item}</Text>}
                style={styles.list}
            />
        </>
    );
}

const styles = StyleSheet.create({
    list: { backgroundColor: "#fff", flex: 1 },
    row: { borderBottomWidth: 1, borderColor: "#ccc", fontSize: 18, height: 56, padding: 16 },
});
