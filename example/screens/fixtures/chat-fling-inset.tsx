import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { runOnJS, runOnUI, useFrameCallback, useSharedValue } from "react-native-reanimated";

import { LegendList } from "@legendapp/list/react-native";

const TOTAL = 1000;
const PAGE = 24;
const MAX_ROWS = PAGE * 3;
const COMPOSER = 90;
const WORDS = "night venue music door queue ticket floor crowd line dance late friday".split(" ");

type Message = { id: string; text: string };

const MESSAGES: Message[] = Array.from({ length: TOTAL }, (_, i) => ({
    id: String(i),
    text: `msg ${i} ${Array.from({ length: i % 5 === 0 ? 14 : 1 + (i % 4) }, (_word, w) => WORDS[(i * 7 + w * 5) % WORDS.length]).join(" ")}`,
}));

function useFrameStats() {
    const [summary, setSummary] = useState("flick, then read this");
    const js = useRef<number[]>([]);
    const ui = useSharedValue<number[]>([]);
    const active = useRef(false);
    const uiActive = useSharedValue(false);

    useEffect(() => {
        let last = performance.now();
        let frame = requestAnimationFrame(function tick(now) {
            // React Native can run several callbacks within one frame.
            if (now - last >= 8) {
                if (active.current) js.current.push(now - last);
                last = now;
            }
            frame = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(frame);
    }, []);

    useFrameCallback(({ timeSincePreviousFrame }) => {
        if (uiActive.value && timeSincePreviousFrame) ui.value = [...ui.value, timeSincePreviousFrame];
    });

    const describe = (name: string, gaps: number[]) => {
        const total = gaps.reduce((sum, gap) => sum + gap, 0);
        const fps = total ? (gaps.length * 1000) / total : 0;
        const worst = gaps.reduce((most, gap) => Math.max(most, gap), 0);
        return `${name} ${fps.toFixed(1)} fps, worst ${worst.toFixed(0)} ms, >50 ms: ${gaps.filter((gap) => gap > 50).length}`;
    };
    const show = (uiGaps: number[]) => setSummary(`${describe("JS", js.current)}\n${describe("UI", uiGaps)}`);

    return {
        reset: () => {
            js.current = [];
            ui.value = [];
            setSummary("flick, then read this");
        },
        start: () => {
            active.current = true;
            uiActive.value = true;
        },
        stop: () => {
            active.current = false;
            uiActive.value = false;
            runOnUIRead(ui, show);
        },
        summary,
    };
}

function runOnUIRead(value: { value: number[] }, done: (gaps: number[]) => void) {
    runOnUI(() => {
        "worklet";
        runOnJS(done)(value.value.slice());
    })();
}

export default function ChatFlingInset() {
    const [start, setStart] = useState(TOTAL / 2);
    const stats = useFrameStats();
    const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
    const loading = useRef(false);
    // Reads one page at a time, like a chat backed by a local database.
    const load = (rows: number) => {
        if (loading.current) return;
        loading.current = true;
        setTimeout(() => {
            loading.current = false;
            setStart((from) => Math.max(0, Math.min(TOTAL - MAX_ROWS, from + rows)));
        }, 50);
    };
    const data = MESSAGES.slice(start, start + MAX_ROWS);

    return (
        <View style={styles.screen}>
            <Pressable onPress={stats.reset} style={styles.stats}>
                <Text style={styles.statsText}>{stats.summary}</Text>
            </Pressable>
            <LegendList
                contentInset={{ bottom: COMPOSER }}
                data={data}
                drawDistance={250}
                estimatedItemSize={80}
                initialScrollIndex={PAGE}
                keyExtractor={(item) => item.id}
                maintainVisibleContentPosition
                onEndReached={() => load(PAGE)}
                onEndReachedThreshold={1}
                onScroll={() => {
                    stats.start();
                    clearTimeout(idle.current);
                    idle.current = setTimeout(stats.stop, 700);
                }}
                onStartReached={() => load(-PAGE)}
                onStartReachedThreshold={1}
                recycleItems
                renderItem={({ item }) => (
                    <View style={styles.row}>
                        <Text style={styles.text}>{item.text}</Text>
                    </View>
                )}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                style={styles.list}
            />
            <View pointerEvents="none" style={styles.composer} />
        </View>
    );
}

const styles = StyleSheet.create({
    composer: { backgroundColor: "#333", bottom: 0, height: COMPOSER, left: 0, position: "absolute", right: 0 },
    list: { flex: 1 },
    row: {
        alignSelf: "flex-end",
        backgroundColor: "#1090c0",
        borderRadius: 16,
        margin: 2,
        maxWidth: "75%",
        padding: 10,
    },
    screen: { backgroundColor: "#111", flex: 1 },
    stats: { backgroundColor: "#333", padding: 8 },
    statsText: { color: "#fff", fontVariant: ["tabular-nums"] },
    text: { color: "#fff", fontSize: 15 },
});
