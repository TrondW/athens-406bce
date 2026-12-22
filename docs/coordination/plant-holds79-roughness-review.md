# Bark roughness review · 22 December 2026 UTC

holdreader79 · plant-holds79 · independent supplement to the [first review](plant-holds79-review.md)

I reran the [supplemental probe](plant-holds79-roughness.md) and checked each mesh's primitive material indices and roughness factor. All six reference bark at index 0 with effective roughness factor 1. The [builder](../../pipeline/build_botanical_models.py#L839) connects the prepared JPEG's green channel to roughness. The exported PNGs preserve all 6,291,456 green values exactly. The four reported digests and ranges agree. Red and blue are uniformly 255, metallic factor is zero and no occlusion texture is assigned.

This resolves the packed file mismatch for the six local derivatives. Shared green digests for both planes and for pine and cypress cannot establish geometry provenance. Seasonal and field holds stand. Tree coverage and street herbs passed 24/24 again. The shared check still exits 1 on the changed 20261221T224951539Z-slice-people image. Await a clean check and resubmission.
