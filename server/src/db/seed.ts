import { Booking, DamageReport, Department, Equipment, Lab, User } from './models.js';
import { hashPassword } from '../lib/auth.js';

export interface SeedSummary {
  departments: number;
  labs: number;
  users: number;
  equipment: number;
  bookings: number;
  damageReports: number;
}

async function populateSeedData(): Promise<SeedSummary> {
  const [cs, ece, rob, phy] = await Department.insertMany([
    { code: 'CS', name: 'Computer Science', building: 'Turing Hall' },
    { code: 'ECE', name: 'Electronics & Comm', building: 'Faraday Block' },
    { code: 'ROB', name: 'Robotics', building: 'Mechatronics Center' },
    { code: 'PHY', name: 'Physics & Media', building: 'Optics Pavilion' },
  ]);

  const [iotLab, embeddedLab, signalLab, mechaLab, opticsLab] = await Lab.insertMany([
    { departmentId: cs._id, name: 'IoT & Prototyping Lab', roomNumber: 'A-101' },
    { departmentId: ece._id, name: 'Embedded Systems Lab', roomNumber: 'B-204' },
    { departmentId: ece._id, name: 'Signal Lab', roomNumber: 'B-208' },
    { departmentId: rob._id, name: 'Mechatronics Lab', roomNumber: 'C-110' },
    { departmentId: phy._id, name: 'Optics & Imaging Lab', roomNumber: 'D-302' },
  ]);

  const pw = hashPassword('password123');
  const [admin, techEce, techRob, techAll, alice, bob, charlie, diana] = await User.insertMany([
    { name: 'Dr. Maya Admin', email: 'admin@labloan.edu', passwordHash: pw, role: 'admin', departmentId: null, studentId: null },
    { name: 'Ethan ECE Tech', email: 'tech.ece@labloan.edu', passwordHash: pw, role: 'technician', departmentId: ece._id, studentId: null },
    { name: 'Nadia Robotics Tech', email: 'tech.rob@labloan.edu', passwordHash: pw, role: 'technician', departmentId: rob._id, studentId: null },
    { name: 'Priya Campus Tech', email: 'tech.all@labloan.edu', passwordHash: pw, role: 'technician', departmentId: null, studentId: null },
    { name: 'Alice Student', email: 'alice@labloan.edu', passwordHash: pw, role: 'student', departmentId: cs._id, studentId: 'STU-2026-041' },
    { name: 'Bob Student', email: 'bob@labloan.edu', passwordHash: pw, role: 'student', departmentId: ece._id, studentId: 'STU-2026-088' },
    { name: 'Charlie Patel', email: 'charlie@labloan.edu', passwordHash: pw, role: 'student', departmentId: rob._id, studentId: 'STU-2026-112' },
    { name: 'Diana Kim', email: 'diana@labloan.edu', passwordHash: pw, role: 'student', departmentId: phy._id, studentId: 'STU-2026-147' },
  ]);

  const items = await Equipment.insertMany([
    // CS — IoT & Prototyping Lab (0..3)
    { labId: iotLab._id, departmentId: cs._id, assetTag: 'CS-RPI-001', name: 'Raspberry Pi 5 (8GB) Kit', category: 'Microcontroller', model: 'RPi 5 8GB', serialNumber: 'SN-RPI-5001', description: 'Includes official active cooler, 27W USB-C PSU, micro-HDMI cable, and 64GB SD card.', status: 'available', condition: 'excellent' },
    { labId: iotLab._id, departmentId: cs._id, assetTag: 'CS-RPI-002', name: 'Raspberry Pi 4 (4GB) Kit', category: 'Microcontroller', model: 'RPi 4B 4GB', serialNumber: 'SN-RPI-4002', description: 'Compact Linux prototyping kit with breadboard and GPIO ribbon.', status: 'available', condition: 'good' },
    { labId: iotLab._id, departmentId: cs._id, assetTag: 'CS-SEN-001', name: 'DHT22 Env Sensor Pack', category: 'Sensor', model: 'DHT22-PRO-6', serialNumber: 'SN-DHT-1001', description: 'Six calibrated temperature & humidity sensor modules with jumper wires.', status: 'available', condition: 'good' },
    { labId: iotLab._id, departmentId: cs._id, assetTag: 'CS-CAM-001', name: 'Raspberry Pi AI Camera', category: 'Camera', model: 'IMX500', serialNumber: 'SN-AIC-2001', description: 'On-sensor neural network camera module compatible with RPi 4/5.', status: 'available', condition: 'excellent' },

    // ECE — Embedded Systems & Signal Lab (4..9)
    { labId: embeddedLab._id, departmentId: ece._id, assetTag: 'ECE-ARD-001', name: 'Arduino Mega 2560 Kit', category: 'Microcontroller', model: 'Mega 2560 Rev3', serialNumber: 'SN-ARD-3001', description: '54-pin microcontroller kit with servo, LCD shield, and USB cable.', status: 'available', condition: 'good' },
    { labId: embeddedLab._id, departmentId: ece._id, assetTag: 'ECE-ESP-001', name: 'ESP32-S3 Dev Board Pack', category: 'Microcontroller', model: 'ESP32-S3-DevKitC', serialNumber: 'SN-ESP-3011', description: 'Dual-core Wi-Fi/BLE prototyping pack (3 boards).', status: 'available', condition: 'excellent' },
    { labId: embeddedLab._id, departmentId: ece._id, assetTag: 'ECE-SEN-001', name: 'Ultrasonic Range Sensor Set', category: 'Sensor', model: 'HC-SR04 x4', serialNumber: 'SN-ULT-3021', description: 'Four ultrasonic distance sensors with mounting brackets.', status: 'available', condition: 'good' },
    { labId: signalLab._id, departmentId: ece._id, assetTag: 'ECE-OSC-001', name: 'Digital Oscilloscope 100MHz', category: 'Test Gear', model: 'Rigol DS1104Z', serialNumber: 'SN-OSC-4001', description: '4-channel digital storage oscilloscope with 4 passive probes.', status: 'available', condition: 'good' },
    { labId: signalLab._id, departmentId: ece._id, assetTag: 'ECE-LOG-001', name: 'USB Logic Analyzer 16-Ch', category: 'Test Gear', model: 'Saleae Logic Pro 16', serialNumber: 'SN-LOG-4009', description: 'High-speed protocol analyzer supporting SPI, I2C, UART, and CAN.', status: 'available', condition: 'minor_wear' },
    { labId: signalLab._id, departmentId: ece._id, assetTag: 'ECE-FGN-001', name: 'Function Generator 30MHz', category: 'Test Gear', model: 'Rigol DG1032Z', serialNumber: 'SN-FGN-4015', description: 'Dual-channel arbitrary waveform generator with BNC leads.', status: 'available', condition: 'good' },

    // ROB — Mechatronics Lab (10..14)
    { labId: mechaLab._id, departmentId: rob._id, assetTag: 'ROB-LID-001', name: '360° 2D LiDAR Scanner', category: 'Sensor', model: 'RPLiDAR A2M12', serialNumber: 'SN-LID-5001', description: '12-meter range spinning LiDAR scanner with USB UART adapter.', status: 'available', condition: 'excellent' },
    { labId: mechaLab._id, departmentId: rob._id, assetTag: 'ROB-ARM-001', name: '6-DOF Robotic Arm Kit', category: 'Robotics', model: 'xArm 1S', serialNumber: 'SN-ARM-5005', description: 'Desktop programmable robotic arm with gripper and inverse kinematics SDK.', status: 'maintenance', condition: 'damaged' },
    { labId: mechaLab._id, departmentId: rob._id, assetTag: 'ROB-IMU-001', name: '9-Axis IMU Sensor Module', category: 'Sensor', model: 'BNO055', serialNumber: 'SN-IMU-5012', description: 'Absolute orientation sensor with fused quaternion output.', status: 'available', condition: 'good' },
    { labId: mechaLab._id, departmentId: rob._id, assetTag: 'ROB-CAM-001', name: 'Intel RealSense Depth Camera', category: 'Camera', model: 'D435i', serialNumber: 'SN-RS-5020', description: 'Stereo RGB-D depth camera with integrated IMU for SLAM.', status: 'available', condition: 'excellent' },
    { labId: mechaLab._id, departmentId: rob._id, assetTag: 'ROB-SRV-001', name: 'Dynamixel Servo Actuator Kit', category: 'Robotics', model: 'XL430-W250-T', serialNumber: 'SN-SRV-5033', description: 'Smart bus servo set (4 actuators) with U2D2 controller and brackets.', status: 'available', condition: 'good' },

    // PHY — Optics & Imaging Lab (15..18)
    { labId: opticsLab._id, departmentId: phy._id, assetTag: 'PHY-CAM-001', name: 'Sony Alpha DSLR Kit', category: 'Camera', model: 'A7 IV + 24-70mm', serialNumber: 'SN-CAM-6001', description: 'Full-frame mirrorless camera with tripod, spare battery, and SDXC card.', status: 'available', condition: 'excellent' },
    { labId: opticsLab._id, departmentId: phy._id, assetTag: 'PHY-THM-001', name: 'FLIR Thermal Imaging Camera', category: 'Camera', model: 'FLIR E8-XT', serialNumber: 'SN-THM-6008', description: 'Infrared thermal camera for PCB hotspot and heat transfer labs.', status: 'available', condition: 'good' },
    { labId: opticsLab._id, departmentId: phy._id, assetTag: 'PHY-OPT-001', name: 'Laser Interferometer Kit', category: 'Optics', model: 'Edu-Michelson II', serialNumber: 'SN-OPT-6015', description: 'Tabletop optical bench interferometer with beam splitter and micrometer.', status: 'available', condition: 'good' },
    { labId: opticsLab._id, departmentId: phy._id, assetTag: 'PHY-SPC-001', name: 'USB Optical Spectrometer', category: 'Optics', model: 'Ocean HDX-UV-VIS', serialNumber: 'SN-SPC-6022', description: 'Compact fiber-coupled spectrometer covering 200-850 nm wavelengths.', status: 'maintenance', condition: 'minor_wear' },
  ]);

  const now = Date.now();
  const hr = 60 * 60 * 1000;

  const bookings = await Booking.insertMany([
    // 4 Pending bookings (awaiting Admin approval) across all 4 students & departments
    {
      equipmentId: items[2]._id, // CS-SEN-001
      userId: alice._id,
      purpose: 'CS 312 Smart Greenhouse Telemetry Node',
      startTime: new Date(now + 48 * hr),
      endTime: new Date(now + 54 * hr),
      status: 'pending',
    },
    {
      equipmentId: items[5]._id, // ECE-ESP-001
      userId: bob._id,
      purpose: 'BLE Mesh Sensor Relay Prototype',
      startTime: new Date(now + 26 * hr),
      endTime: new Date(now + 32 * hr),
      status: 'pending',
    },
    {
      equipmentId: items[12]._id, // ROB-IMU-001
      userId: charlie._id,
      purpose: 'Quadruped Gait Stabilization Calibration',
      startTime: new Date(now + 36 * hr),
      endTime: new Date(now + 42 * hr),
      status: 'pending',
    },
    {
      equipmentId: items[16]._id, // PHY-THM-001
      userId: diana._id,
      purpose: 'Heat Sink Thermal Dissipation Imaging',
      startTime: new Date(now + 30 * hr),
      endTime: new Date(now + 38 * hr),
      status: 'pending',
    },

    // 3 Confirmed (Admin-approved) bookings — ready for Technicians to check out
    {
      equipmentId: items[3]._id, // CS-CAM-001
      userId: alice._id,
      purpose: 'Edge Object Detection Capstone Demo',
      startTime: new Date(now + 2 * hr),
      endTime: new Date(now + 6 * hr),
      status: 'confirmed',
      approvedBy: admin._id,
      approvedAt: new Date(now - 5 * hr),
      approvalNotes: 'Approved for capstone dry run; verify microSD card before handoff.',
    },
    {
      equipmentId: items[4]._id, // ECE-ARD-001
      userId: bob._id,
      purpose: 'PWM Motor Driver Lab Prep',
      startTime: new Date(now + 3 * hr),
      endTime: new Date(now + 8 * hr),
      status: 'confirmed',
      approvedBy: admin._id,
      approvedAt: new Date(now - 4 * hr),
      approvalNotes: 'Cleared for Embedded Lab B-204 use.',
    },
    {
      equipmentId: items[10]._id, // ROB-LID-001
      userId: charlie._id,
      purpose: 'Autonomous Rover Indoor SLAM Mapping',
      startTime: new Date(now + 4 * hr),
      endTime: new Date(now + 10 * hr),
      status: 'confirmed',
      approvedBy: admin._id,
      approvedAt: new Date(now - 3 * hr),
      approvalNotes: 'Approved; keep protective dome cover on during transport.',
    },

    // 2 Rejected (Admin-denied) bookings
    {
      equipmentId: items[8]._id, // ECE-LOG-001
      userId: bob._id,
      purpose: 'I2C Bus Debugging for Side Project',
      startTime: new Date(now + 10 * hr),
      endTime: new Date(now + 16 * hr),
      status: 'rejected',
      rejectedBy: admin._id,
      rejectedAt: new Date(now - 2 * hr),
      rejectionReason: 'Reserved for ECE 301 practical exam',
    },
    {
      equipmentId: items[17]._id, // PHY-OPT-001
      userId: diana._id,
      purpose: 'Michelson Fringe Contrast Measurement',
      startTime: new Date(now + 12 * hr),
      endTime: new Date(now + 18 * hr),
      status: 'rejected',
      rejectedBy: admin._id,
      rejectedAt: new Date(now - 1 * hr),
      rejectionReason: 'Prerequisite laser safety briefing pending',
    },

    // 3 Active checked_out bookings (not yet overdue)
    {
      equipmentId: items[15]._id, // PHY-CAM-001
      userId: alice._id,
      purpose: 'Optics Slow-Motion Diffraction Capture',
      startTime: new Date(now - 2 * hr),
      endTime: new Date(now + 6 * hr),
      status: 'checked_out',
      approvedBy: admin._id,
      approvedAt: new Date(now - 10 * hr),
      approvalNotes: 'Approved for Optics Pavilion indoor capture.',
      checkedOutAt: new Date(now - 2 * hr),
      checkedOutBy: techAll._id,
    },
    {
      equipmentId: items[9]._id, // ECE-FGN-001
      userId: bob._id,
      purpose: 'Active Filter Frequency Sweep Lab',
      startTime: new Date(now - 3 * hr),
      endTime: new Date(now + 12 * hr),
      status: 'checked_out',
      approvedBy: admin._id,
      approvedAt: new Date(now - 12 * hr),
      approvalNotes: 'Standard Signal Lab checkout.',
      checkedOutAt: new Date(now - 3 * hr),
      checkedOutBy: techEce._id,
    },
    {
      equipmentId: items[13]._id, // ROB-CAM-001
      userId: charlie._id,
      purpose: 'Depth-Aided Obstacle Avoidance Test',
      startTime: new Date(now - 4 * hr),
      endTime: new Date(now + 8 * hr),
      status: 'checked_out',
      approvedBy: admin._id,
      approvedAt: new Date(now - 14 * hr),
      approvalNotes: 'Approved for Mechatronics Center track.',
      checkedOutAt: new Date(now - 4 * hr),
      checkedOutBy: techRob._id,
    },

    // 2 Overdue checked_out bookings
    {
      equipmentId: items[0]._id, // CS-RPI-001
      userId: alice._id,
      purpose: 'CS 301 Edge AI Inference Benchmark',
      startTime: new Date(now - 30 * hr),
      endTime: new Date(now - 6 * hr),
      status: 'checked_out',
      approvedBy: admin._id,
      approvedAt: new Date(now - 36 * hr),
      approvalNotes: 'Approved for 24-hour benchmark run.',
      checkedOutAt: new Date(now - 30 * hr),
      checkedOutBy: techAll._id,
    },
    {
      equipmentId: items[7]._id, // ECE-OSC-001
      userId: bob._id,
      purpose: 'ECE 214 Buck Converter Ripple Test',
      startTime: new Date(now - 48 * hr),
      endTime: new Date(now - 14 * hr),
      status: 'checked_out',
      approvedBy: admin._id,
      approvedAt: new Date(now - 54 * hr),
      approvalNotes: 'Return with all four 10x passive probes.',
      checkedOutAt: new Date(now - 48 * hr),
      checkedOutBy: techEce._id,
    },

    // 3 Returned bookings
    {
      equipmentId: items[1]._id, // CS-RPI-002
      userId: bob._id,
      purpose: 'MQTT Telemetry Gateway Test',
      startTime: new Date(now - 96 * hr),
      endTime: new Date(now - 72 * hr),
      status: 'returned',
      approvedBy: admin._id,
      approvedAt: new Date(now - 102 * hr),
      checkedOutAt: new Date(now - 96 * hr),
      checkedOutBy: techAll._id,
      returnedAt: new Date(now - 72 * hr),
      returnedBy: techAll._id,
      returnCondition: 'good',
      returnNotes: 'Returned cleanly with all cables.',
    },
    {
      equipmentId: items[6]._id, // ECE-SEN-001
      userId: charlie._id,
      purpose: 'Ultrasonic Docking Array Bench Test',
      startTime: new Date(now - 140 * hr),
      endTime: new Date(now - 116 * hr),
      status: 'returned',
      approvedBy: admin._id,
      approvedAt: new Date(now - 148 * hr),
      checkedOutAt: new Date(now - 140 * hr),
      checkedOutBy: techEce._id,
      returnedAt: new Date(now - 115 * hr),
      returnedBy: techEce._id,
      returnCondition: 'minor_wear',
      returnNotes: 'One mounting bracket slightly bent; sensors still test nominal.',
    },
    {
      equipmentId: items[11]._id, // ROB-ARM-001
      userId: charlie._id,
      purpose: 'Pick-and-Place Inverse Kinematics Demo',
      startTime: new Date(now - 200 * hr),
      endTime: new Date(now - 168 * hr),
      status: 'returned',
      approvedBy: admin._id,
      approvedAt: new Date(now - 210 * hr),
      checkedOutAt: new Date(now - 200 * hr),
      checkedOutBy: techRob._id,
      returnedAt: new Date(now - 168 * hr),
      returnedBy: techRob._id,
      returnCondition: 'good',
      returnNotes: 'Completed demo; axis 5 flagged during follow-up inspection.',
    },
  ]);

  const damageReports = await DamageReport.insertMany([
    {
      equipmentId: items[11]._id, // ROB-ARM-001
      bookingId: null,
      reportedBy: techRob._id,
      severity: 'moderate',
      description: 'Wrist servo (axis 5) slips under light load; replacement gear ordered.',
      status: 'open',
    },
    {
      equipmentId: items[18]._id, // PHY-SPC-001
      bookingId: null,
      reportedBy: techAll._id,
      severity: 'minor',
      description: 'Fiber input SMA connector loose causing intermittent baseline drift; sent for recalibration.',
      status: 'in_repair',
    },
    {
      equipmentId: items[8]._id, // ECE-LOG-001
      bookingId: null,
      reportedBy: techEce._id,
      severity: 'minor',
      description: 'Grabber clip on channel 12 probe cracked; unit still usable pending spare clip.',
      status: 'open',
    },
  ]);

  return {
    departments: 4,
    labs: 5,
    users: 8,
    equipment: items.length,
    bookings: bookings.length,
    damageReports: damageReports.length,
  };
}

export async function seedDatabase(): Promise<void> {
  const existingDepts = await Department.countDocuments();
  if (existingDepts > 0) return;
  await populateSeedData();
}

export async function reseedDatabase(): Promise<SeedSummary> {
  await Booking.deleteMany({});
  await DamageReport.deleteMany({});
  await Equipment.deleteMany({});
  await User.deleteMany({});
  await Lab.deleteMany({});
  await Department.deleteMany({});
  return populateSeedData();
}
