plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.onehope.cartridge"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.onehope.cartridge"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }

    // The game page itself (web/index.html) is bundled so same-screen play works with no cartridge.
    sourceSets {
        getByName("main") {
            assets.srcDirs("src/main/assets", "build/generated/gameAssets")
        }
    }
}

val copyGame = tasks.register<Sync>("copyGame") {
    into(layout.buildDirectory.dir("generated/gameAssets"))
    from(rootProject.file("../web/index.html")) { into("game") }
    from(rootProject.file("../audio")) {
        include("Main Menu Theme*.mp3", "Character Select Theme*.mp3", "Battle Theme*.mp3", "Victory Screen Theme*.mp3")
        into("audio")
    }
}
tasks.named("preBuild") { dependsOn(copyGame) }

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-ktx:1.9.3")
}
