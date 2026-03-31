const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const MASTER_DATA = [
  {
    category_number: 1,
    name_th: 'กลยุทธ์องค์กรดิจิทัล',
    name_en: 'Digital Strategy',
    description: 'ประเมินความพร้อมด้านกลยุทธ์และวิสัยทัศน์การเปลี่ยนผ่านสู่ดิจิทัล',
    indicators: [
      {
        indicator_code: '1.1',
        name_th: 'ระดับของกลยุทธ์การดำเนินงานดิจิทัล',
        name_en: 'Level of Digital Operational Strategy',
        description: 'วัดระดับการมีกลยุทธ์และแผนงานด้านดิจิทัลขององค์กร',
        levels: [
          { level_number: 1, name_en: 'No Strategy', description_th: 'ยังไม่มีกลยุทธ์และเป้าหมายด้านดิจิทัลที่ชัดเจน ดำเนินงานตามสถานการณ์', evidence_example: 'ไม่มีเอกสารกลยุทธ์' },
          { level_number: 2, name_en: 'Strategy Defined', description_th: 'มีกลยุทธ์ดิจิทัลเบื้องต้น แต่ยังไม่ได้นำไปปฏิบัติอย่างจริงจัง', evidence_example: 'เอกสารกลยุทธ์, แผนงาน' },
          { level_number: 3, name_en: 'Strategy Deployed', description_th: 'กลยุทธ์ดิจิทัลได้รับการนำไปปฏิบัติและมีการติดตามผลสม่ำเสมอ', evidence_example: 'รายงานการติดตาม KPI, การประชุมทบทวนกลยุทธ์' },
          { level_number: 4, name_en: 'Strategy Optimized', description_th: 'กลยุทธ์ดิจิทัลมีการปรับปรุงต่อเนื่อง ขับเคลื่อนด้วยข้อมูล มีการเทียบเคียงระดับสากล', evidence_example: 'รายงาน Benchmarking, แผนปรับกลยุทธ์รายปี' },
        ],
      },
      {
        indicator_code: '1.2',
        name_th: 'การกำหนดเป้าหมายและตัวชี้วัดด้านดิจิทัล',
        name_en: 'Digital Goal & KPI Setting',
        description: 'วัดความชัดเจนของเป้าหมายและ KPI ด้านดิจิทัล',
        levels: [
          { level_number: 1, name_en: 'No KPI', description_th: 'ไม่มีการกำหนดเป้าหมายหรือตัวชี้วัดด้านดิจิทัล', evidence_example: 'ไม่มีเอกสาร KPI' },
          { level_number: 2, name_en: 'KPI Defined', description_th: 'มีการกำหนด KPI ด้านดิจิทัลบางส่วน แต่ยังไม่ครอบคลุม', evidence_example: 'ตาราง KPI, เป้าหมายรายปี' },
          { level_number: 3, name_en: 'KPI Measured', description_th: 'มี KPI ครอบคลุม มีการวัดและรายงานผลสม่ำเสมอ', evidence_example: 'Dashboard KPI, รายงานรายเดือน' },
          { level_number: 4, name_en: 'KPI Optimized', description_th: 'KPI เชื่อมโยงกับกลยุทธ์องค์กร มีการวิเคราะห์แนวโน้มและปรับเป้าหมายอย่างต่อเนื่อง', evidence_example: 'ระบบ BI, การวิเคราะห์ Trend' },
        ],
      },
      {
        indicator_code: '1.3',
        name_th: 'การลงทุนและงบประมาณด้านเทคโนโลยีดิจิทัล',
        name_en: 'Digital Technology Investment & Budget',
        description: 'วัดการจัดสรรงบประมาณและการลงทุนด้านดิจิทัล',
        levels: [
          { level_number: 1, name_en: 'No Budget', description_th: 'ไม่มีการจัดสรรงบประมาณสำหรับการพัฒนาดิจิทัลโดยเฉพาะ', evidence_example: 'แผนงบประมาณ' },
          { level_number: 2, name_en: 'Ad-hoc Budget', description_th: 'มีงบประมาณดิจิทัลแบบ Ad-hoc ตามความต้องการเฉพาะกิจ', evidence_example: 'แผนงบประมาณ IT รายปี' },
          { level_number: 3, name_en: 'Planned Budget', description_th: 'มีการวางแผนงบประมาณดิจิทัลล่วงหน้าอย่างเป็นระบบ', evidence_example: 'แผนงบประมาณระยะกลาง (3 ปี)' },
          { level_number: 4, name_en: 'Strategic Investment', description_th: 'การลงทุนดิจิทัลเชื่อมโยงกับกลยุทธ์องค์กร มีการวัด ROI และปรับแผนอย่างต่อเนื่อง', evidence_example: 'รายงาน ROI, แผนการลงทุนระยะยาว' },
        ],
      },
    ],
  },
  {
    category_number: 2,
    name_th: 'บุคลากรองค์กรดิจิทัล',
    name_en: 'Digital Workforce',
    description: 'ประเมินความพร้อมของบุคลากรและวัฒนธรรมองค์กรด้านดิจิทัล',
    indicators: [
      {
        indicator_code: '2.1',
        name_th: 'ทักษะและความสามารถดิจิทัลของบุคลากร',
        name_en: 'Digital Skills & Competency',
        description: 'วัดระดับทักษะดิจิทัลของพนักงานในองค์กร',
        levels: [
          { level_number: 1, name_en: 'Basic', description_th: 'บุคลากรมีทักษะดิจิทัลพื้นฐาน เช่น การใช้คอมพิวเตอร์ อีเมล', evidence_example: 'ประวัติการฝึกอบรม' },
          { level_number: 2, name_en: 'Intermediate', description_th: 'บุคลากรส่วนใหญ่มีทักษะใช้ซอฟต์แวร์เฉพาะทางได้', evidence_example: 'ผลการประเมินทักษะ, ใบรับรอง' },
          { level_number: 3, name_en: 'Advanced', description_th: 'มีบุคลากรที่มีทักษะดิจิทัลระดับสูง เช่น Data Analysis, Automation', evidence_example: 'โครงการที่ใช้ทักษะดิจิทัลขั้นสูง' },
          { level_number: 4, name_en: 'Expert', description_th: 'องค์กรมีผู้เชี่ยวชาญด้านดิจิทัลในทุกสายงาน สามารถพัฒนาและสอนบุคลากรอื่นได้', evidence_example: 'ผู้เชี่ยวชาญด้าน AI/IoT, โปรแกรม Mentoring' },
        ],
      },
      {
        indicator_code: '2.2',
        name_th: 'การพัฒนาและฝึกอบรมด้านดิจิทัล',
        name_en: 'Digital Training & Development',
        description: 'วัดความสม่ำเสมอและประสิทธิภาพของการฝึกอบรมดิจิทัล',
        levels: [
          { level_number: 1, name_en: 'No Training', description_th: 'ไม่มีแผนการฝึกอบรมด้านดิจิทัลที่ชัดเจน', evidence_example: 'ไม่มีแผนการฝึกอบรม' },
          { level_number: 2, name_en: 'Occasional Training', description_th: 'มีการจัดฝึกอบรมเป็นครั้งคราว ตามความต้องการเฉพาะโครงการ', evidence_example: 'บันทึกการฝึกอบรม' },
          { level_number: 3, name_en: 'Planned Training', description_th: 'มีแผนการฝึกอบรมดิจิทัลประจำปีครอบคลุมทุกระดับ', evidence_example: 'แผนการฝึกอบรมประจำปี, ผลการประเมินหลังฝึกอบรม' },
          { level_number: 4, name_en: 'Continuous Learning', description_th: 'มีระบบการเรียนรู้ต่อเนื่อง (e-Learning, Digital Academy) และวัดผลลัพธ์ชัดเจน', evidence_example: 'ระบบ LMS, รายงาน Skill Development' },
        ],
      },
      {
        indicator_code: '2.3',
        name_th: 'วัฒนธรรมและภาวะผู้นำด้านดิจิทัล',
        name_en: 'Digital Culture & Leadership',
        description: 'วัดการสนับสนุนของผู้บริหารและวัฒนธรรมองค์กรด้านดิจิทัล',
        levels: [
          { level_number: 1, name_en: 'Resistant', description_th: 'ผู้บริหารยังไม่เห็นความสำคัญของดิจิทัล บุคลากรต่อต้านการเปลี่ยนแปลง', evidence_example: 'สัมภาษณ์ผู้บริหาร' },
          { level_number: 2, name_en: 'Aware', description_th: 'ผู้บริหารรับรู้ความสำคัญ แต่ยังขาดการสนับสนุนอย่างจริงจัง', evidence_example: 'นโยบายดิจิทัล, การสื่อสารจากผู้บริหาร' },
          { level_number: 3, name_en: 'Supportive', description_th: 'ผู้บริหารสนับสนุนอย่างจริงจัง มีการจัดตั้งทีมดิจิทัลและกำหนดเป็นวาระองค์กร', evidence_example: 'ทีม Digital Transformation, งบประมาณ' },
          { level_number: 4, name_en: 'Digital-First', description_th: 'วัฒนธรรม Digital-First หยั่งรากในองค์กร พนักงานทุกระดับมีส่วนร่วมในการพัฒนาดิจิทัล', evidence_example: 'โครงการนวัตกรรมจากพนักงาน, รางวัล Digital Award' },
        ],
      },
    ],
  },
  {
    category_number: 3,
    name_th: 'เทคโนโลยีดิจิทัล',
    name_en: 'Digital Technology',
    description: 'ประเมินความพร้อมด้านโครงสร้างพื้นฐานและเทคโนโลยีดิจิทัล',
    indicators: [
      {
        indicator_code: '3.1',
        name_th: 'โครงสร้างพื้นฐานเครือข่ายและการเชื่อมต่อ',
        name_en: 'Network Infrastructure & Connectivity',
        description: 'วัดความพร้อมของโครงสร้างพื้นฐานเครือข่ายภายในโรงงาน',
        levels: [
          { level_number: 1, name_en: 'Basic Network', description_th: 'มีเครือข่ายพื้นฐาน เช่น LAN, Wi-Fi สำหรับสำนักงานเท่านั้น', evidence_example: 'แผนผังเครือข่าย' },
          { level_number: 2, name_en: 'Factory Network', description_th: 'มีเครือข่ายครอบคลุมพื้นที่การผลิต สามารถเชื่อมต่อเครื่องจักรได้บางส่วน', evidence_example: 'แผนผังเครือข่ายโรงงาน' },
          { level_number: 3, name_en: 'Integrated Network', description_th: 'เครือข่ายครอบคลุมทุกพื้นที่ มีการแบ่ง Segment และมีความปลอดภัย', evidence_example: 'Network Diagram, นโยบาย Network Security' },
          { level_number: 4, name_en: 'Smart Network', description_th: 'มี Industrial Network (OT/IT Convergence), รองรับ IIoT และ 5G/Edge Computing', evidence_example: 'ระบบ IIoT, Edge Device, รายงาน Network Performance' },
        ],
      },
      {
        indicator_code: '3.2',
        name_th: 'ระบบอัตโนมัติและหุ่นยนต์',
        name_en: 'Automation & Robotics',
        description: 'วัดระดับการใช้ระบบอัตโนมัติและหุ่นยนต์ในกระบวนการผลิต',
        levels: [
          { level_number: 1, name_en: 'Manual', description_th: 'กระบวนการผลิตพึ่งพาแรงงานมนุษย์เป็นหลัก ไม่มีระบบอัตโนมัติ', evidence_example: 'แผนผังกระบวนการผลิต' },
          { level_number: 2, name_en: 'Semi-Automated', description_th: 'มีการใช้เครื่องจักรกึ่งอัตโนมัติในบางขั้นตอน', evidence_example: 'รายการเครื่องจักร, คู่มือการใช้งาน' },
          { level_number: 3, name_en: 'Automated', description_th: 'มีระบบอัตโนมัติในกระบวนการหลัก รวมถึง PLC/SCADA', evidence_example: 'ระบบ PLC, รายงานประสิทธิภาพการผลิต' },
          { level_number: 4, name_en: 'Intelligent Automation', description_th: 'มีการใช้หุ่นยนต์ (AMR, Collaborative Robot) และ AI ในการควบคุมระบบ', evidence_example: 'หุ่นยนต์ Cobot, ระบบ AI-driven Automation' },
        ],
      },
      {
        indicator_code: '3.3',
        name_th: 'IoT และเซ็นเซอร์อัจฉริยะ',
        name_en: 'IoT & Smart Sensors',
        description: 'วัดระดับการใช้ IoT และเซ็นเซอร์ในการเก็บข้อมูลการผลิต',
        levels: [
          { level_number: 1, name_en: 'No IoT', description_th: 'ยังไม่มีการใช้ IoT หรือเซ็นเซอร์ดิจิทัลในกระบวนการผลิต', evidence_example: 'ไม่มีระบบ IoT' },
          { level_number: 2, name_en: 'Basic Sensors', description_th: 'มีการติดตั้งเซ็นเซอร์พื้นฐาน เก็บข้อมูลบางส่วนแบบ Manual', evidence_example: 'รายการเซ็นเซอร์, บันทึกข้อมูล' },
          { level_number: 3, name_en: 'Connected IoT', description_th: 'เซ็นเซอร์และ IoT Device เชื่อมต่อกันและส่งข้อมูลแบบ Real-time', evidence_example: 'ระบบ IoT Platform, Dashboard การผลิต' },
          { level_number: 4, name_en: 'Smart IIoT', description_th: 'IIoT ครอบคลุมทุกกระบวนการ มีการวิเคราะห์ข้อมูลแบบ Real-time และ Predictive', evidence_example: 'IIoT Dashboard, รายงาน Predictive Analytics' },
        ],
      },
      {
        indicator_code: '3.4',
        name_th: 'ระบบซอฟต์แวร์การผลิต (ERP/MES/SCADA)',
        name_en: 'ERP/MES/SCADA Systems',
        description: 'วัดระดับการใช้ซอฟต์แวร์บริหารจัดการการผลิต',
        levels: [
          { level_number: 1, name_en: 'Spreadsheet', description_th: 'ใช้ Excel หรือระบบกระดาษในการจัดการข้อมูลการผลิต', evidence_example: 'ไฟล์ Excel, แบบฟอร์มกระดาษ' },
          { level_number: 2, name_en: 'Basic Software', description_th: 'มีซอฟต์แวร์บัญชีหรือสต๊อกพื้นฐาน แต่ยังไม่ครอบคลุมการผลิต', evidence_example: 'ซอฟต์แวร์บัญชี, ระบบสต๊อก' },
          { level_number: 3, name_en: 'Integrated System', description_th: 'มี ERP หรือ MES ที่ครอบคลุมการผลิต มีการเชื่อมต่อข้อมูลระหว่างแผนก', evidence_example: 'ระบบ ERP, MES, คู่มือระบบ' },
          { level_number: 4, name_en: 'Fully Integrated', description_th: 'ERP/MES/SCADA เชื่อมต่อกันอย่างสมบูรณ์ มีการวิเคราะห์ข้อมูลแบบ Real-time ครบวงจร', evidence_example: 'Digital Twin, ระบบ End-to-end Integration' },
        ],
      },
      {
        indicator_code: '3.5',
        name_th: 'ความมั่นคงปลอดภัยทางไซเบอร์',
        name_en: 'Cybersecurity',
        description: 'วัดระดับมาตรการและนโยบายความมั่นคงปลอดภัยทางไซเบอร์',
        levels: [
          { level_number: 1, name_en: 'Minimal', description_th: 'มีมาตรการความปลอดภัยขั้นต่ำ เช่น Antivirus พื้นฐาน', evidence_example: 'ซอฟต์แวร์ Antivirus' },
          { level_number: 2, name_en: 'Basic Security', description_th: 'มี Firewall, Password Policy และการสำรองข้อมูลพื้นฐาน', evidence_example: 'นโยบาย IT Security, Firewall Log' },
          { level_number: 3, name_en: 'Managed Security', description_th: 'มีนโยบาย Cybersecurity ชัดเจน, การฝึกอบรม, และการตอบสนองต่อภัยคุกคาม', evidence_example: 'Security Policy, แผน Incident Response, การฝึกอบรม' },
          { level_number: 4, name_en: 'Resilient Security', description_th: 'มีระบบ Security Operations (SOC), Zero Trust Architecture และการตรวจสอบอย่างต่อเนื่อง', evidence_example: 'ระบบ SIEM, รายงาน Security Audit, ใบรับรอง ISO 27001' },
        ],
      },
      {
        indicator_code: '3.6',
        name_th: 'การวิเคราะห์ข้อมูลและปัญญาประดิษฐ์',
        name_en: 'Data Analytics & AI',
        description: 'วัดระดับการใช้ข้อมูลและ AI ในการตัดสินใจทางธุรกิจ',
        levels: [
          { level_number: 1, name_en: 'No Analytics', description_th: 'ไม่มีการวิเคราะห์ข้อมูลอย่างเป็นระบบ การตัดสินใจอาศัยประสบการณ์', evidence_example: 'ไม่มีระบบวิเคราะห์' },
          { level_number: 2, name_en: 'Basic Analytics', description_th: 'มีการสรุปข้อมูลพื้นฐาน รายงาน Excel, Dashboard ง่ายๆ', evidence_example: 'รายงานประจำเดือน, Dashboard Excel' },
          { level_number: 3, name_en: 'Advanced Analytics', description_th: 'มีระบบ BI วิเคราะห์ข้อมูลเชิงลึก สามารถคาดการณ์แนวโน้มได้', evidence_example: 'ระบบ BI, Predictive Model' },
          { level_number: 4, name_en: 'AI-Driven', description_th: 'ใช้ AI/ML ในการตัดสินใจอัตโนมัติ เช่น Predictive Maintenance, Quality Control', evidence_example: 'ระบบ AI, รายงาน Model Accuracy, โครงการ AI ที่ประสบความสำเร็จ' },
        ],
      },
    ],
  },
  {
    category_number: 4,
    name_th: 'การผลิตและการทำงานแบบดิจิทัล',
    name_en: 'Digital Manufacturing & Operations',
    description: 'ประเมินความพร้อมด้านกระบวนการผลิตและการดำเนินงานแบบดิจิทัล',
    indicators: [
      {
        indicator_code: '4.1',
        name_th: 'กระบวนการผลิตแบบดิจิทัล',
        name_en: 'Digital Manufacturing Process',
        description: 'วัดระดับการนำดิจิทัลเข้ามาใช้ในกระบวนการผลิต',
        levels: [
          { level_number: 1, name_en: 'Paper-based', description_th: 'กระบวนการผลิตยังใช้กระดาษและการสื่อสารแบบ Manual เป็นหลัก', evidence_example: 'Work Order กระดาษ' },
          { level_number: 2, name_en: 'Digitized', description_th: 'มีการแปลงเอกสารกระดาษเป็นดิจิทัล แต่ยังไม่มีการเชื่อมต่อระบบ', evidence_example: 'ระบบ e-Document, สแกนเอกสาร' },
          { level_number: 3, name_en: 'Digital Process', description_th: 'กระบวนการผลิตหลักดำเนินการด้วยระบบดิจิทัล มีการติดตามแบบ Real-time', evidence_example: 'ระบบ MES, Production Tracking' },
          { level_number: 4, name_en: 'Smart Manufacturing', description_th: 'มี Smart Manufacturing ครบวงจร ระบบ Cyber-Physical ที่ควบคุมและปรับตัวอัตโนมัติ', evidence_example: 'Digital Twin, Smart Factory Certification' },
        ],
      },
      {
        indicator_code: '4.2',
        name_th: 'การจัดการคุณภาพแบบดิจิทัล',
        name_en: 'Digital Quality Management',
        description: 'วัดระดับการใช้ดิจิทัลในการควบคุมและประกันคุณภาพ',
        levels: [
          { level_number: 1, name_en: 'Manual QC', description_th: 'การตรวจสอบคุณภาพทำด้วยมือ บันทึกบนกระดาษ', evidence_example: 'แบบฟอร์มตรวจสอบกระดาษ' },
          { level_number: 2, name_en: 'Digital Records', description_th: 'มีการบันทึกข้อมูลคุณภาพในระบบดิจิทัล แต่ยังวิเคราะห์แยกส่วน', evidence_example: 'ระบบบันทึก QC, Excel' },
          { level_number: 3, name_en: 'Integrated QMS', description_th: 'มีระบบ QMS ดิจิทัล เชื่อมต่อกับสายการผลิต ตรวจสอบแบบ Real-time', evidence_example: 'ระบบ QMS, SPC Chart, รายงานคุณภาพ' },
          { level_number: 4, name_en: 'AI Quality', description_th: 'ใช้ AI/Computer Vision ในการตรวจสอบคุณภาพอัตโนมัติ Zero Defect Manufacturing', evidence_example: 'ระบบ AI Vision, รายงาน First Pass Yield, Zero Defect Report' },
        ],
      },
      {
        indicator_code: '4.3',
        name_th: 'การบำรุงรักษาเชิงพยากรณ์',
        name_en: 'Predictive Maintenance',
        description: 'วัดระดับการใช้เทคโนโลยีในการบำรุงรักษาเครื่องจักร',
        levels: [
          { level_number: 1, name_en: 'Reactive', description_th: 'ซ่อมเมื่อเสีย (Reactive Maintenance) ไม่มีแผนการบำรุงรักษา', evidence_example: 'บันทึกการซ่อม' },
          { level_number: 2, name_en: 'Preventive', description_th: 'มีแผนการบำรุงรักษาเชิงป้องกัน (Preventive Maintenance) ตามกำหนดเวลา', evidence_example: 'แผน PM, บันทึกการบำรุงรักษา' },
          { level_number: 3, name_en: 'Condition-based', description_th: 'มีการตรวจสอบสภาพเครื่องจักรด้วยเซ็นเซอร์ (Condition Monitoring)', evidence_example: 'ระบบ Condition Monitoring, รายงาน OEE' },
          { level_number: 4, name_en: 'Predictive', description_th: 'ใช้ AI/ML คาดการณ์การเสียก่อนเกิด (Predictive Maintenance) ลดเวลาหยุดเครื่อง', evidence_example: 'ระบบ Predictive Maintenance, รายงาน MTBF/MTTR' },
        ],
      },
      {
        indicator_code: '4.4',
        name_th: 'การจัดการห่วงโซ่อุปทานดิจิทัล',
        name_en: 'Digital Supply Chain Management',
        description: 'วัดระดับการใช้ดิจิทัลในการบริหารจัดการห่วงโซ่อุปทาน',
        levels: [
          { level_number: 1, name_en: 'Manual', description_th: 'การจัดการ Supply Chain ยังใช้วิธีการ Manual โทรศัพท์ กระดาษ', evidence_example: 'ใบสั่งซื้อกระดาษ, โทรศัพท์' },
          { level_number: 2, name_en: 'Basic Digital', description_th: 'มีการใช้ Email และ Excel ในการสื่อสารกับ Supplier', evidence_example: 'Email, Spreadsheet การจัดการสต๊อก' },
          { level_number: 3, name_en: 'Connected SCM', description_th: 'มีระบบ SCM ดิจิทัล เชื่อมต่อกับ Supplier หลักแบบ Real-time', evidence_example: 'ระบบ SCM, EDI, Supplier Portal' },
          { level_number: 4, name_en: 'Smart SCM', description_th: 'Supply Chain อัจฉริยะ ใช้ AI วางแผนความต้องการ ติดตาม Real-time ตลอดห่วงโซ่', evidence_example: 'ระบบ AI Demand Planning, Supply Chain Visibility Dashboard' },
        ],
      },
    ],
  },
  {
    category_number: 5,
    name_th: 'เครือข่ายการผลิตและการทำงานแบบดิจิทัล',
    name_en: 'Digital Manufacturing Network',
    description: 'ประเมินความพร้อมด้านการเชื่อมต่อและเครือข่ายดิจิทัลกับภายนอก',
    indicators: [
      {
        indicator_code: '5.1',
        name_th: 'การเชื่อมต่อและแบ่งปันข้อมูลกับคู่ค้าทางดิจิทัล',
        name_en: 'Digital Partner Connectivity',
        description: 'วัดระดับการเชื่อมต่อข้อมูลกับลูกค้า คู่ค้า และ Supplier',
        levels: [
          { level_number: 1, name_en: 'Isolated', description_th: 'ไม่มีการแบ่งปันข้อมูลดิจิทัลกับคู่ค้าภายนอก', evidence_example: 'ไม่มีการเชื่อมต่อภายนอก' },
          { level_number: 2, name_en: 'Basic Sharing', description_th: 'มีการแบ่งปันข้อมูลพื้นฐานผ่าน Email หรือ Web Portal', evidence_example: 'Web Portal, Email' },
          { level_number: 3, name_en: 'Integrated', description_th: 'มีการเชื่อมต่อ API กับระบบของคู่ค้าหลัก แบ่งปันข้อมูลแบบ Real-time', evidence_example: 'API Integration, B2B Portal, EDI' },
          { level_number: 4, name_en: 'Ecosystem', description_th: 'เป็นส่วนหนึ่งของ Digital Ecosystem ที่แบ่งปันข้อมูลตลอดทั้ง Value Chain', evidence_example: 'Digital Platform, Blockchain Supply Chain, Ecosystem Report' },
        ],
      },
      {
        indicator_code: '5.2',
        name_th: 'แพลตฟอร์มและระบบนิเวศดิจิทัล',
        name_en: 'Digital Platform & Ecosystem',
        description: 'วัดการมีส่วนร่วมในแพลตฟอร์มดิจิทัลและระบบนิเวศอุตสาหกรรม',
        levels: [
          { level_number: 1, name_en: 'No Platform', description_th: 'ยังไม่มีการใช้แพลตฟอร์มดิจิทัลในการดำเนินธุรกิจ', evidence_example: 'ไม่มีแพลตฟอร์ม' },
          { level_number: 2, name_en: 'Basic Platform', description_th: 'มีการใช้แพลตฟอร์มทั่วไป เช่น E-commerce, Social Media ในการทำธุรกิจ', evidence_example: 'บัญชี E-commerce, Social Media Business' },
          { level_number: 3, name_en: 'Industry Platform', description_th: 'มีการใช้แพลตฟอร์มเฉพาะอุตสาหกรรม หรือสร้างแพลตฟอร์มของตนเอง', evidence_example: 'Industry Platform, B2B Marketplace, Digital Catalog' },
          { level_number: 4, name_en: 'Platform Leader', description_th: 'เป็น Platform Leader ในระบบนิเวศ มีการสร้าง Innovation และความร่วมมือผ่านแพลตฟอร์ม', evidence_example: 'Platform Revenue, Partner Ecosystem, Innovation Lab' },
        ],
      },
    ],
  },
];

async function main() {
  console.log('Seeding master data...');

  for (const cat of MASTER_DATA) {
    const category = await prisma.category.upsert({
      where: { category_id: cat.category_number },
      update: {},
      create: {
        category_id: cat.category_number,
        category_number: cat.category_number,
        name_th: cat.name_th,
        name_en: cat.name_en,
        description: cat.description,
      },
    });

    for (const ind of cat.indicators) {
      const indicator = await prisma.indicator.upsert({
        where: { indicator_code: ind.indicator_code },
        update: {},
        create: {
          category_id: category.category_id,
          indicator_code: ind.indicator_code,
          name_th: ind.name_th,
          name_en: ind.name_en,
          description: ind.description,
        },
      });

      for (const lv of ind.levels) {
        await prisma.level.upsert({
          where: {
            indicator_id_level_number: {
              indicator_id: indicator.indicator_id,
              level_number: lv.level_number,
            },
          },
          update: {},
          create: {
            indicator_id: indicator.indicator_id,
            level_number: lv.level_number,
            name_en: lv.name_en,
            description_th: lv.description_th,
            evidence_example: lv.evidence_example,
          },
        });
      }
    }
  }

  // Default admin account
  const adminEmail = 'admin@id4mas.local';
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    await prisma.user.create({
      data: {
        first_name: 'Admin',
        last_name: 'ID4MAS',
        email: adminEmail,
        password_hash: await bcrypt.hash('Admin@1234', 12),
        role: 'admin',
      },
    });
    console.log('Created default admin: admin@id4mas.local / Admin@1234');
  }

  console.log('Seed complete.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
