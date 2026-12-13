# Rive cat walk

A rigged 2D tabby with a looping walk, written straight to a Rive runtime file
(`cat-walk.riv`) by a script, without the Rive editor.

- `riv.py`: a small writer for the `.riv` binary format (format 7). Type and
  property keys are taken from the generated definitions in Rive's open-source
  runtimes.
- `make_cat.py`: builds the cat and its `walk` animation.
  `python3 make_cat.py cat-walk.riv [tabbyBrown|tabbyGrey|tabbyGinger]`
- `preview.html`: plays the file with the official web runtime
  (`@rive-app/canvas`); serve this folder over HTTP and open it.

How the cat is built:

- Each leg is a chain of Rive nodes: femur or upper arm, shin or forearm,
  foot, toes. The nodes' rotations are keyed, so the pieces turn at their joints.
- The joint angles come from the gait solver of the Blender walk cycle
  (`../blender-cat/walk_rig.py`): a walking gait with the paws planted during
  stance and keyed swing poses.
- Each hind thigh is one shape from the rump to the knee. Its outline points are
  blended between the pelvis and the femur by how far down the femur they lie
  (skinning, baked into vertex keys). The haunch keeps its place, and the knee
  swings out from under it. The thigh's outline goes under the shin and its fill
  over it, so there is no line at the knee. The buttock lies on the torso's
  outline, and below it the back of the thigh is rebuilt in every pose as a
  slightly bulging line from the seat bone to the calf, so it runs on into the
  calf whether the leg is forward or back. The top of the near thigh fades out,
  so the torso's stripes run on into it. The femur is shorter and the tibia longer than in the 3D rig, so the knee
  sits up at the flank.
- Each front upper arm is skinned the same way, between the shoulder blade
  (which pivots about its top on the chest) and the humerus, so the shoulder
  stays part of the chest and the elbow swings beneath it.
- The toes lie flat in stance. While a paw is carried, the toe joint eases from
  its lift-off bend to nearly straight and back to its touch-down bend, so the
  paw turns with the foot rather than on its own. The front wrist folds a little
  less than in the 3D rig. All four paws have the toes marked.
- The head is drawn side on: a round skull, a short nose with a slight stop, a
  whisker pad and a small chin, a big eye near the front, and broad ears set
  towards the back.
- The tail is one path whose vertices are keyed every other frame.
- The body and head bob and nod slightly.
- Each leg draws all its outlines first and its fills on top, so the joints show
  no seams.
- Tabby markings are separate shapes clipped to the piece they sit on, so
  recolouring the coat changes only a few fills.

The animation is in place (a treadmill): the cat travels 5.2 rig units (83 px of
the 200 px artboard) per cycle, so to keep the paws planted, move it across
the screen by that much per loop.
