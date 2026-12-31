/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7e5eb42b'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "8257f2bd945c665a341d70d059e4235b"
  }, {
    "url": "pwa-512x512.png",
    "revision": "12b8948fd6b01382cdb548daccfd6255"
  }, {
    "url": "pwa-192x192.png",
    "revision": "f02e71d22d08c3e6b79e0ef1e97f4ccb"
  }, {
    "url": "index.html",
    "revision": "31ca3a372f46215fd6eca81ad6c2b927"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "d1b837977946c8dbc1391f49df78a88d"
  }, {
    "url": "assets/vc_boardroom_scene_1798363720647-CbcAHl31.jpg",
    "revision": null
  }, {
    "url": "assets/title_hero_art_1794389356542-6yhmep_H.jpg",
    "revision": null
  }, {
    "url": "assets/tech_logos_sheet_1794394089735-DKhCfdj3.jpg",
    "revision": null
  }, {
    "url": "assets/startup_office_iso_1794389298149-D8fyhK44.jpg",
    "revision": null
  }, {
    "url": "assets/sandbox_bliss_wallpaper_1798310954830-B79tsGUr.jpg",
    "revision": null
  }, {
    "url": "assets/rival_showdown_stage_1798363719545-CND-3d-z.jpg",
    "revision": null
  }, {
    "url": "assets/reviewer_avatars_grid_1794838947741-BZ7kIEjB.jpg",
    "revision": null
  }, {
    "url": "assets/research_lab_scene_1798358824893-Bgbk-B3V.jpg",
    "revision": null
  }, {
    "url": "assets/research_lab_iso_1794389313093-_0CIr2IJ.jpg",
    "revision": null
  }, {
    "url": "assets/office_tier5_campus_1794483469007-B1tr3yc4.jpg",
    "revision": null
  }, {
    "url": "assets/office_tier4_skyscraper_1794483483425-D9qN-9O-.jpg",
    "revision": null
  }, {
    "url": "assets/office_tier3_loft_1794483452249-PVm6IqHj.jpg",
    "revision": null
  }, {
    "url": "assets/office_tier2_incubator_1794483451467-p6jjB3Zh.jpg",
    "revision": null
  }, {
    "url": "assets/office_tier1_garage_1794483452356-DX0zEVil.jpg",
    "revision": null
  }, {
    "url": "assets/office_chaos_vignette_1798363729586-D83EDEKf.jpg",
    "revision": null
  }, {
    "url": "assets/keynote_stage_scene_1798358824854-Cbv0aouF.jpg",
    "revision": null
  }, {
    "url": "assets/industry_events_scene_1798358826119-CGen_aO0.jpg",
    "revision": null
  }, {
    "url": "assets/index-uw9LXUfy.js",
    "revision": null
  }, {
    "url": "assets/index-BbuC9174.css",
    "revision": null
  }, {
    "url": "assets/hackathon_hall_scene_1798363721273-xA0LrKM3.jpg",
    "revision": null
  }, {
    "url": "assets/gpu_v100_pcie_1794483416596-B9tIZaH8.jpg",
    "revision": null
  }, {
    "url": "assets/gpu_intel_gaudi3_1794483435565-DDe0UpwB.jpg",
    "revision": null
  }, {
    "url": "assets/gpu_h100_hopper_1794483418935-CSX0ygWg.jpg",
    "revision": null
  }, {
    "url": "assets/gpu_google_tpuv5p_1794483434487-D_yfgYmK.jpg",
    "revision": null
  }, {
    "url": "assets/gpu_custom_asic_1794483435554-Y2slxH--.jpg",
    "revision": null
  }, {
    "url": "assets/gpu_cards_lineup_1794394057764-DMw-kf5_.jpg",
    "revision": null
  }, {
    "url": "assets/gpu_b200_blackwell_1794483418964-D2ZOiG6K.jpg",
    "revision": null
  }, {
    "url": "assets/gpu_amd_mi300x_1794483433980-qD1DkUWq.jpg",
    "revision": null
  }, {
    "url": "assets/gpu_a100_sxm_1794483417660-oHDxx9qF.jpg",
    "revision": null
  }, {
    "url": "assets/founder_room_iso_1794389283832-De4ZySMK.jpg",
    "revision": null
  }, {
    "url": "assets/executive_suite_iso_1794389341895-BcSQ_tmR.jpg",
    "revision": null
  }, {
    "url": "assets/employee_avatars_grid_1794394074212-BKKTo0mS.jpg",
    "revision": null
  }, {
    "url": "assets/datacenter_iso_1794389326218-DZAmkfw5.jpg",
    "revision": null
  }, {
    "url": "assets/customer_pilot_studio_1798363722572-DYe_esVu.jpg",
    "revision": null
  }, {
    "url": "assets/crab_field_ops_scene_1798358824829-CwYPkTJL.jpg",
    "revision": null
  }, {
    "url": "assets/blackout_datacenter_scene_1798358824178-9t_yLBdd.jpg",
    "revision": null
  }, {
    "url": "assets/awards_gala_stage_1798363719893-DHu5wfyG.jpg",
    "revision": null
  }, {
    "url": "assets/avatar_marc_vc_1794483503941--ThS5FQl.jpg",
    "revision": null
  }, {
    "url": "assets/avatar_kara_journalist_1794483504835-BZTtvKnm.jpg",
    "revision": null
  }, {
    "url": "assets/avatar_elena_wife_1794483503758-CAx-n68_.jpg",
    "revision": null
  }, {
    "url": "assets/avatar_alex_researcher_1794483504809-oiZZ9zWr.jpg",
    "revision": null
  }, {
    "url": "assets/arena_gauntlet_stage_1798358824319-wlYrHWi9.jpg",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "d1b837977946c8dbc1391f49df78a88d"
  }, {
    "url": "pwa-192x192.png",
    "revision": "f02e71d22d08c3e6b79e0ef1e97f4ccb"
  }, {
    "url": "pwa-512x512.png",
    "revision": "12b8948fd6b01382cdb548daccfd6255"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "8257f2bd945c665a341d70d059e4235b"
  }, {
    "url": "manifest.webmanifest",
    "revision": "7bae1cc6aa5cc43b4ac26dbdd06f2824"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("/index.html")));

}));
