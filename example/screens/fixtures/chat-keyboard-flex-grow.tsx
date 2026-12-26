import type * as React from "react";
import { useRef } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { KeyboardProvider, KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KeyboardAwareLegendList, useKeyboardChatComposerInset } from "@legendapp/list/keyboard";
import type { LegendListRef } from "@legendapp/list/react-native";

const MESSAGES = ["One", "Two", "Three"];

export default function ChatKeyboardFlexGrow() {
    const insets = useSafeAreaInsets();
    const listRef = useRef<LegendListRef>(null);
    const composerRef = useRef<React.ComponentRef<typeof View>>(null);
    const { contentInsetEndAdjustment, onComposerLayout } = useKeyboardChatComposerInset(listRef, composerRef, 60);

    return (
        <KeyboardProvider>
            <View style={styles.screen}>
                <KeyboardAwareLegendList
                    alignItemsAtEnd
                    contentContainerStyle={styles.content}
                    contentInsetEndAdjustment={contentInsetEndAdjustment}
                    data={MESSAGES}
                    estimatedItemSize={48}
                    initialScrollAtEnd
                    keyboardOffset={insets.bottom}
                    keyExtractor={(item) => item}
                    maintainVisibleContentPosition
                    ref={listRef}
                    renderItem={({ item }) => <Text style={styles.message}>{item}</Text>}
                    style={styles.screen}
                />
                <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }} style={styles.sticky}>
                    <View
                        onLayout={onComposerLayout}
                        ref={composerRef}
                        style={[styles.composer, { paddingBottom: insets.bottom }]}
                    >
                        <TextInput multiline placeholder="Type a message" style={styles.input} />
                    </View>
                </KeyboardStickyView>
            </View>
        </KeyboardProvider>
    );
}

const styles = StyleSheet.create({
    composer: { backgroundColor: "#ddd", padding: 8 },
    content: { flexGrow: 1 },
    input: { backgroundColor: "#fff", borderRadius: 8, fontSize: 16, maxHeight: 120, padding: 10 },
    message: {
        alignSelf: "flex-end",
        backgroundColor: "#cde8ff",
        borderRadius: 12,
        fontSize: 16,
        margin: 4,
        padding: 10,
    },
    screen: { backgroundColor: "#fff", flex: 1 },
    sticky: { bottom: 0, left: 0, position: "absolute", right: 0 },
});
