#pragma once
#include <stdint.h>

// Logical colors are always RGB; the pixel driver handles wire order.
enum class LightMode { Standby, Menu, Active, Win, Loss };
struct GameLight {
  LightMode mode = LightMode::Standby;
  uint32_t color = 0x0000FF, since = 0, connectedAt = 0, faultAt = 0;
  bool greeting = false, fault = false;

  bool result() const { return mode == LightMode::Win || mode == LightMode::Loss; }
  void set(LightMode next, uint32_t rgb, uint32_t now) {
    if ((result() && next == LightMode::Active) || (mode == next && color == rgb)) return;
    mode = next; color = rgb; since = now;
  }
  void connection(bool failed, uint32_t now) {
    if (failed && !fault) faultAt = now;
    fault = failed;
    greeting = !failed;
    connectedAt = now;
  }
  uint32_t sample(uint32_t now) {
    const uint32_t t = now - since;
    if (greeting && now - connectedAt >= 800) greeting = false;
    if (fault) return doubleFlash((now - faultAt) % 2000) ? 0xFF0000 : 0;
    if (!result() && greeting) return doubleFlash(now - connectedAt) ? 0x00FF00 : 0;
    unsigned level = 255;
    if (mode == LightMode::Standby) {
      unsigned phase = t % 2000;
      level = (phase < 1000 ? phase : 2000-phase) * 255 / 1000;
    } else if (mode == LightMode::Win && t < 3000) level = t % 1000 < 500 ? 255 : 0;
    else if (mode == LightMode::Loss) level = t < 2000 ? (2000-t)*255/2000 : 0;
    return (((color >> 16)*level/255)<<16) | ((((color>>8)&255)*level/255)<<8) | ((color&255)*level/255);
  }
  static bool doubleFlash(uint32_t t) { return t < 800 && t % 400 < 200; }
};
