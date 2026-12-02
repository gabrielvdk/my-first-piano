// The Android Gradle Plugin is only put on the classpath where an Android SDK exists
// (see settings.gradle.kts), so the pure-Kotlin :core module builds without Google's servers.
buildscript {
    val hasAndroidSdk = System.getenv("ANDROID_HOME") != null ||
        System.getenv("ANDROID_SDK_ROOT") != null ||
        rootProject.file("local.properties").let { it.exists() && it.readText().contains("sdk.dir") }
    repositories {
        google()
        mavenCentral()
    }
    dependencies {
        if (hasAndroidSdk) classpath("com.android.tools.build:gradle:8.7.3")
    }
}

plugins {
    id("org.jetbrains.kotlin.android") version "2.1.0" apply false
    id("org.jetbrains.kotlin.jvm") version "2.1.0" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.1.0" apply false
    id("org.jetbrains.kotlin.plugin.serialization") version "2.1.0" apply false
}
