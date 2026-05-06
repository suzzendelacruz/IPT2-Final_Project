import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  BackHandler,
  ScrollView,
  Keyboard,
  Pressable,
  StatusBar,
  Text,
  TextInput,
  View,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";

interface Task {
  id: string;
  text: string;
  done: boolean;
}

const STORAGE_KEY = "simple_tasks";

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try { setTasks(JSON.parse(raw)); }
        catch { setTasks([]); }
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!loading) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks, loading]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (Keyboard.isVisible()) { Keyboard.dismiss(); return true; }
      return false;
    });
    return () => sub.remove();
  }, []);

  const total     = tasks.length;
  const doneCount = tasks.filter((t) => t.done).length;
  const pending   = total - doneCount;
  const progress  = total > 0 ? Math.round((doneCount / total) * 100) : 0;
  const hasText   = input.trim().length > 0;

  const addTask = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed) { Alert.alert("Hold on", "Write something first."); return; }
    setTasks((prev) => [{ id: Date.now().toString(), text: trimmed, done: false }, ...prev]);
    setInput("");
    inputRef.current?.focus();
  }, [input]);

  const toggleTask = useCallback((id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }, []);

  const deleteTask = useCallback((id: string) => {
    Alert.alert("Remove task", "This will be gone forever.", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => setTasks((prev) => prev.filter((t) => t.id !== id)) },
    ]);
  }, []);

  const markAllDone = useCallback(() => {
    if (!tasks.length) return Alert.alert("Empty list", "Add some tasks first.");
    if (tasks.every((t) => t.done)) return Alert.alert("All done!", "Nothing left to complete.");
    setTasks((prev) => prev.map((t) => ({ ...t, done: true })));
  }, [tasks]);

  const clearCompleted = useCallback(() => {
    const count = tasks.filter((t) => t.done).length;
    if (!count) return Alert.alert("Nothing here", "No completed tasks to clear.");
    Alert.alert("Clear completed", `Delete ${count} task${count > 1 ? "s" : ""}?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: () => setTasks((prev) => prev.filter((t) => !t.done)) },
    ]);
  }, [tasks]);

  if (loading) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#7c3aed" />
      </View>
    );
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-white">
      <StatusBar barStyle="dark-content" backgroundColor="white" />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View className="px-5 pt-5">

          {/* ── Top bar ── */}
          <View className="flex-row items-center justify-between mb-7">
            <View>
              <Text className="text-gray-600 text-\[11px] font-semibold tracking-\[2px] uppercase">
                My Workspace
              </Text>
              <Text className="text-gray-900 text-\[26px] font-extrabold mt-0.5 tracking-tight">
                Focus List
              </Text>
            </View>
          </View>

          {/* ── Stats card ── */}
          <View className="bg-gray-100 rounded-2xl border border-gray-200 p-4 mb-4">
            <View className="flex-row justify-between mb-4">
              {[
                { label: "Total", value: total,     color: "text-violet-400" },
                { label: "Done",  value: doneCount, color: "text-emerald-400" },
                { label: "Left",  value: pending,   color: "text-orange-400" },
              ].map(({ label, value, color }) => (
                <View key={label} className="flex-1 items-center">
                  <Text className={`${color} text-3xl font-extrabold`}>{value}</Text>
                  <Text className="text-gray-700 text-\[10px] font-semibold tracking-widest uppercase mt-0.5">
                    {label}
                  </Text>
                </View>
              ))}
            </View>

            <View className="h-1 bg-gray-300 rounded-full">
              <View
                className="h-1 bg-violet-500 rounded-full"
                style={{ width: `${progress}%` }}
              />
            </View>
            <Text className="text-gray-700 text-\[11px] text-right mt-1.5">
              {progress}% complete
            </Text>
          </View>

          {/* ── Action buttons ── */}
          <View className="flex-row gap-2.5 mb-5">
            <Pressable
              onPress={markAllDone}
              style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
              className="flex-1 bg-violet-600 rounded-2xl py-3 flex-row items-center justify-center">
              <Feather name="check-square" size={14} color="white" />
              <Text className="text-white text-xs font-bold ml-1.5">All Done</Text>
            </Pressable>

            <Pressable
              onPress={clearCompleted}
              style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
              className="flex-1 bg-gray-200 border border-gray-300 rounded-2xl py-3 flex-row items-center justify-center">
              <Feather name="trash" size={14} color="#ea580c" />
              <Text className="text-orange-600 text-xs font-bold ml-1.5">Clear Done</Text>
            </Pressable>
          </View>

          {/* ── Input ── */}
          <View className="flex-row items-center bg-gray-100 border border-gray-300 rounded-2xl px-3.5 py-1 mb-7">
            <Feather name="edit-3" size={15} color="#9ca3af" style={{ marginRight: 10 }} />
            <TextInput
              ref={inputRef}
              className="flex-1 text-gray-900 text-sm py-3"
              placeholder="Add a new task..."
              placeholderTextColor="#9ca3af"
              value={input}
              onChangeText={setInput}
              onSubmitEditing={addTask}
              returnKeyType="done"
              underlineColorAndroid="transparent"
              maxLength={150}
            />
            <Pressable
              onPress={addTask}
              disabled={!hasText}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              className={`w-9 h-9 rounded-xl items-center justify-center ${hasText ? "bg-violet-600" : "bg-gray-200"}`}>
              <Feather name="arrow-up" size={16} color={hasText ? "white" : "#9ca3af"} />
            </Pressable>
          </View>

          {/* ── Empty state ── */}
          {tasks.length === 0 ? (
            <View className="items-center py-16">
              <View className="w-18 h-18 rounded-3xl bg-gray-100 border border-gray-200 items-center justify-center mb-4">
                <MaterialCommunityIcons name="text-box-check-outline" size={34} color="#9ca3af" />
              </View>
              <Text className="text-gray-700 text-base font-bold">Nothing here yet</Text>
              <Text className="text-gray-600 text-sm mt-1">Start adding tasks above</Text>
            </View>
          ) : (
            /* ── Task list ── */
            <View className="gap-2">
              {tasks.map((item) => (
                <View
                  key={item.id}
                  className={`flex-row items-center rounded-2xl border overflow-hidden ${
                    item.done
                      ? "bg-gray-100 border-gray-200 opacity-50"
                      : "bg-white border-gray-300"
                  }`}>

                  <View
                    className={`w-0.5 self-stretch ${item.done ? "bg-gray-300" : "bg-violet-600"}`}
                  />

                  <Pressable
                    onPress={() => toggleTask(item.id)}
                    style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                    className={`w-6 h-6 rounded-lg border-2 items-center justify-center mx-3 my-3.5 flex-shrink-0 ${
                      item.done
                        ? "bg-emerald-500 border-emerald-600"
                        : "bg-transparent border-gray-400"
                    }`}>
                    {item.done && <Feather name="check" size={12} color="white" />}
                  </Pressable>

                  <Text
                    numberOfLines={3}
                    className={`flex-1 text-sm font-medium leading-5 ${
                      item.done ? "text-gray-500 line-through" : "text-gray-800"
                    }`}>
                    {item.text}
                  </Text>

                  <Pressable
                    onPress={() => deleteTask(item.id)}
                    style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                    className="w-8 h-8 rounded-xl bg-red-100 items-center justify-center mx-2 flex-shrink-0">
                    <Feather name="x" size={14} color="#dc2626" />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}