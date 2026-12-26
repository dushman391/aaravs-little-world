import type { RhymeId } from "@alw/shared";
import type { RhymeSceneBuilder } from "../types.ts";
import { buildJackJill } from "./jackJill.ts";
import {
  buildJohnny,
  buildMacDonald,
  buildMary,
  buildRain,
} from "./maryMacDonaldJohnnyRain.ts";
import {
  buildBus,
  buildHeadShoulders,
  buildSpider,
  buildTeddy,
} from "./spiderTeddyBusHead.ts";
import { buildBuckle, buildHumpty, buildTwinkle } from "./twinkleHumptyBuckle.ts";

export const RHYME_SCENE_BUILDERS: Readonly<Record<RhymeId, RhymeSceneBuilder>> = {
  twinkle: buildTwinkle,
  humpty: buildHumpty,
  jackjill: buildJackJill,
  buckle: buildBuckle,
  spider: buildSpider,
  teddy: buildTeddy,
  bus: buildBus,
  headshoulders: buildHeadShoulders,
  mary: buildMary,
  macdonald: buildMacDonald,
  johnny: buildJohnny,
  rain: buildRain,
};
