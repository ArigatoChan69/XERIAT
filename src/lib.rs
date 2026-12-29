//! SI units. Positive steering and yaw are clockwise along the route.
use wasm_bindgen::prelude::*;
const DT: f64 = 1. / 60.;
struct Spec {
    mass: f64,
    wheelbase: f64,
    kw: f64,
    nm: f64,
    radius: f64,
    cda: f64,
    idle: f64,
    minratio: f64,
    maxratio: f64,
    efficiency: f64,
}
include!(concat!(env!("OUT_DIR"), "/cars.rs"));
#[wasm_bindgen]
#[derive(Default)]
pub struct Drive {
    id: usize,
    pub v: f64,
    pub offset: f64,
    pub heading: f64,
    pub rpm: f64,
    pub ratio: f64,
    pub steer: f64,
    pub throttle: f64,
    pub boost: f64,
    pub torque: f64,
    pub ax: f64,
    pub ay: f64,
    pub slip: f64,
    pub fuel: f64,
    pub drag: f64,
    pub grip: f64,
    pub roll: f64,
    rollrate: f64,
    pub hits: u32,
}
#[wasm_bindgen]
impl Drive {
    #[wasm_bindgen(constructor)]
    pub fn new(id: usize) -> Self {
        Self {
            id: id.min(1),
            ratio: CARS[id.min(1)].maxratio,
            ..Default::default()
        }
    }
    pub fn reset(&mut self) {
        self.v = 0.;
        self.heading = 0.;
        self.offset = 0.;
        self.steer = 0.;
    }
    #[allow(clippy::too_many_arguments)]
    pub fn step(
        &mut self,
        pedal: f64,
        brake: f64,
        wheel: f64,
        gear: i32,
        on: bool,
        grade: f64,
        curve: f64,
        wet: f64,
        assist: bool,
    ) -> f64 {
        let c = &CARS[self.id];
        let m = c.mass + 75.;
        let h = self.id == 0;
        let speed = self.v.abs();
        let dir = gear.signum() as f64;
        let throttle = if on && gear != 0 {
            pedal.clamp(0., 1.)
        } else {
            0.
        };
        self.throttle += (throttle - self.throttle) * 0.14;
        self.boost += ((if h { self.throttle } else { 0. }) - self.boost) * 0.05;
        let split = !h && speed > 17. && self.throttle < 0.6;
        let target = if gear == 2 {
            3100. + self.throttle * 2700.
        } else {
            1300. + speed * 18. + self.throttle * (if h { 4150. } else { 4450. })
        };
        let wheel_rpm = speed * 30. / (std::f64::consts::PI * c.radius);
        let want =
            (target / wheel_rpm.max(1.)).clamp(if split { 1.88 } else { c.minratio }, c.maxratio);
        self.ratio += (want - self.ratio) * if split { 0.04 } else { 0.095 };
        let rpm = if !on {
            0.
        } else if gear == 0 {
            c.idle
        } else {
            (wheel_rpm * self.ratio)
                .max(c.idle + 1900. * self.throttle)
                .min(6450.)
        };
        self.rpm += (rpm - self.rpm) * 0.12;
        let map = if h {
            (self.rpm / 1700.).clamp(0.52, 1.) * (0.65 + 0.35 * self.boost)
        } else {
            1. - 0.21 * ((self.rpm - 4200.) / 3400.).powi(2)
        };
        self.torque = if on {
            self.throttle * (map * c.nm).min(9549. * c.kw / self.rpm.max(500.))
        } else {
            0.
        };
        self.grip = 9.81 * (0.94 - 0.37 * wet.clamp(0., 1.));
        let limit = 0.54 / (1. + speed.powi(2) * 0.011);
        let follow = if assist {
            curve * c.wheelbase - 0.46 * self.heading - 0.013 * self.offset
        } else {
            0.
        };
        self.steer += ((wheel * limit + follow).clamp(-0.55, 0.55) - self.steer) * 0.13;
        let demand = speed * speed * self.steer.tan() / c.wheelbase;
        self.ay = demand.clamp(-self.grip * 0.96, self.grip * 0.96);
        self.slip = (demand - self.ay) / self.grip;
        let spare = (self.grip * self.grip - self.ay * self.ay).sqrt();
        let front = (0.61 - self.ax * 0.5 / (9.81 * c.wheelbase)).clamp(0.42, 0.75);
        let force = (self.torque * self.ratio * c.efficiency / c.radius).min(spare * front * m);
        self.drag = 0.59 * c.cda * speed * speed;
        let resist = 0.012 * m * 9.81
            + self.drag
            + if gear != 0 && on {
                (1. - self.throttle) * speed * (if gear == 2 { 19. } else { 7. })
            } else {
                0.
            };
        let propelled = self.v + (force * dir / m - 9.81 * grade) * DT;
        let old = self.v;
        self.v = propelled.signum()
            * (propelled.abs() - DT * (resist / m + spare * brake.clamp(0., 1.))).max(0.);
        self.v = self.v.clamp(-9., if h { 55.56 } else { 49. });
        self.ax = (self.v - old) / DT;
        self.rollrate += (self.ay * 0.55 - self.roll * 85. - self.rollrate * 13.) * DT;
        self.roll += self.rollrate * DT;
        let ds = self.v * self.heading.cos() * DT;
        let yaw = if speed > 0.05 { self.ay / old } else { 0. };
        self.heading = (self.heading + yaw * DT - curve * ds).clamp(-1.35, 1.35);
        self.offset += self.v * self.heading.sin() * DT;
        if self.offset.abs() > 5.45 {
            self.offset = self.offset.signum() * 5.4;
            self.heading = 0.;
            self.v *= 0.55;
            self.hits += 1;
        }
        self.fuel = if on {
            (if h { 0.82 } else { 0.69 })
                + self.torque * self.rpm / 9549. * 0.326
                + 0.00009 * self.rpm
        } else {
            0.
        };
        ds
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    fn brake(id: usize, wet: f64) -> f64 {
        let mut a = Drive::new(id);
        a.v = 100. / 3.6;
        let mut d = 0.;
        for _ in 0..600 {
            d += a.step(0., 1., 0., 1, true, 0., 0., wet, true);
        }
        assert_eq!(a.v, 0.);
        d
    }
    #[test]
    fn calibration() {
        for i in 0..2 {
            let mut a = Drive::new(i);
            let mut times = vec![];
            let mut fuel = 0.;
            for t in 1..2400 {
                a.step(1., 0., 0., 1, true, 0., 0., 0., true);
                fuel += a.fuel * DT / 3600.;
                if a.v * 3.6 >= [60., 80., 100., 120.][times.len()] {
                    times.push(t as f64 * DT);
                    if times.len() == 4 {
                        break;
                    }
                }
            }
            let dry = brake(i, 0.);
            let wet = brake(i, 1.);
            println!("car {i} times {times:?} 80–120 {:.2}s dry {dry:.2}m wet {wet:.2}m fuel to 120 {fuel:.3}L",times[3]-times[1]);
            assert!(wet > dry && dry > 35. && wet < 80. && fuel > 0.);
            assert!((times[2] - [8.2, 10.2][i]).abs() < 2.5);
            for _ in 0..600 {
                a.step(0., 0., 0., 1, true, 0., 0., 0., true);
            }
            assert!(a.v < 33.);
            for _ in 0..600 {
                a.step(1., 0., 0., 1, true, 0.06, 0., 0., true);
            }
            assert!(a.v > 24.);
        }
    }
    #[test]
    fn cruise_and_corner() {
        for (id, spec) in CARS.iter().enumerate() {
            let mut a = Drive::new(id);
            a.v = 25.;
            let mut liters = 0.;
            for _ in 0..36000 {
                a.step(
                    ((25. - a.v) * 0.5).clamp(0., 1.),
                    0.,
                    0.,
                    1,
                    true,
                    0.,
                    0.001,
                    0.,
                    true,
                );
                liters += a.fuel * DT / 3600.;
            }
            assert!((a.v - 25.).abs() < 1. && a.offset.abs() < 1.);
            println!(
                "{id} cruise {:.1} km/h {:.2} L/100km",
                a.v * 3.6,
                liters / 0.15
            );
            a.reset();
            for _ in 0..90 {
                a.step(0., 0., 1., 1, true, 0., 0., 0., false);
            }
            let radius = spec.wheelbase / a.steer.tan();
            assert!((3.9..5.).contains(&radius));
            println!("{id} minimum bicycle radius {radius:.2}m");
        }
    }
}
