# MediaPipe's native code finds its Java classes and fields by name.
-keep class com.google.mediapipe.** { *; }
-keep class com.google.protobuf.** { *; }
# Its logger looks for its own class name on the call stack and refuses to start without it.
-keep class com.google.common.flogger.** { *; }
-dontwarn com.google.mediapipe.**
-dontwarn com.google.auto.value.**
-dontwarn javax.lang.model.**
-dontwarn autovalue.shaded.**
