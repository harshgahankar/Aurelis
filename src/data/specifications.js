// One source for every technical figure on the site.
export const SPECIFICATIONS = [
  { id: 'aerodynamics', title: 'Aerodynamics', image: 'spoiler', text: 'The body does most of the work. The nose splits the air, the shoulders keep it attached and the diffuser draws it out from under the floor.',
    rows: [['Drag coefficient', 'Cd 0.29'], ['Downforce at 250 km/h', '142 kg'], ['With Aerodynamic Package', '228 kg'], ['Grille shutters', 'Active, 0 to 90°']] },
  { id: 'chassis', title: 'Chassis', image: 'sunset-rear', text: 'An aluminium spaceframe with carbon fiber sills. The V8 sits behind the front axle and drives the rear wheels through a rear-mounted gearbox.',
    rows: [['Structure', 'Aluminium and carbon fiber'], ['Dry weight', '1,640 kg'], ['Weight distribution', '49:51'], ['Suspension', 'Double wishbone, adaptive dampers'], ['Steering ratio', '12.8:1']] },
  { id: 'braking', title: 'Braking', image: 'wheel', text: 'Ventilated discs and fixed calipers at every corner. The Performance Package replaces the discs with carbon ceramic.',
    rows: [['Front', '410 mm, six pistons'], ['Rear', '390 mm, four pistons'], ['100–0 km/h', '30.5 m'], ['Carbon ceramic saving', '19 kg']] },
  { id: 'wheels', title: 'Wheels and tires', image: 'night', text: 'Four forged designs from 20 to 22 inches. Each keeps the same rolling diameter, so ride height never changes.',
    rows: [['Diameters', '20, 21 or 22 inch'], ['Front tires', '255/35 ZR21'], ['Rear tires', '305/30 ZR21'], ['Rolling diameter', '856 mm']] },
  { id: 'interior', title: 'Interior craftsmanship', image: 'interior', text: 'The driver sits on the centreline with a passenger on either side, set back for shoulder room. Leather is cut, skived and stitched by hand.',
    rows: [['Seating', '1 + 2, central driver'], ['Leather', '14 hides, six colours'], ['Visible stitches', '4,800'], ['Seat adjustment', '18-way'], ['Trim', 'Metal, carbon fiber, wood or lacquer']] },
  { id: 'technology', title: 'Technology', image: 'headlight', text: 'Displays stay dark until they are needed. Lights read the road ahead and shape the beam around other traffic.',
    rows: [['Driver display', '12.3-inch OLED, 120 Hz'], ['Console touchscreens', 'Two, 8.8-inch'], ['Headlights', 'Matrix LED, 600 m range'], ['Audio', '19 speakers, 1,180 W']] },
];
export const ENGINE = [['Engine', '4.0L Twin-Turbo V8'], ['Power', '720 HP at 7,000 rpm'], ['Torque', '850 Nm, 2,750 to 5,500 rpm'], ['Transmission', '8-Speed Transmission'], ['0–100 km/h', '3.1 seconds'], ['Top speed', '335 km/h']];
export const DIMENSIONS = { length: 4850, width: 1980, height: 1310, wheelbase: 2850 };
// Output curves for the engine chart: [rpm, horsepower, newton metres]. HP = Nm x rpm / 7127.
export const CURVES = [[1000, 53, 380], [1500, 116, 550], [2000, 199, 710], [2500, 291, 830], [2750, 328, 850], [3500, 417, 850], [4500, 537, 850], [5500, 656, 850], [6000, 685, 814], [6500, 706, 774], [7000, 720, 733], [7500, 695, 660]];
