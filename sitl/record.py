"""Record a local, disarmed ArduCopter SITL session without external services."""
import argparse
import csv
from pathlib import Path
import subprocess
import tempfile
import time
from pymavlink import mavutil

HEADER = ['time_s', 'voltage_v', 'current_a', 'gps_fix', 'armed']


def capture(binary, scenario, seconds):
    link = mavutil.mavlink_connection('udpin:127.0.0.1:0')
    port = link.port.getsockname()[1]
    with tempfile.TemporaryDirectory() as folder:
        param = Path(folder) / 'case.parm'
        param.write_text('BATT_MONITOR 4\nSIM_GPS1_ENABLE '+str(int(scenario == 'normal'))+'\n')
        cmd = [str(binary.resolve()), '--model', 'quad', '--speedup','3',
               '--defaults',str(param),'--serial0',f'udpclient:127.0.0.1:{port}',
               '--serial1','none','--serial2','none']
        rows = []
        with subprocess.Popen(cmd, cwd=folder, stdout=subprocess.DEVNULL) as proc:
            try:
                deadline = time.monotonic()+seconds/3+12
                boot = start = gps = armed = None
                while time.monotonic()<deadline:
                    if proc.poll() is not None:
                        raise RuntimeError('SITL terminó antes de completar la captura')
                    msg=link.recv_match(blocking=True,timeout=1)
                    if not msg:
                        continue
                    kind=msg.get_type()
                    if kind=='HEARTBEAT':
                        if armed is None:
                            link.mav.request_data_stream_send(msg.get_srcSystem(),msg.get_srcComponent(),
                                mavutil.mavlink.MAV_DATA_STREAM_ALL, 5, 1)
                        armed=int(bool(msg.base_mode & mavutil.mavlink.MAV_MODE_FLAG_SAFETY_ARMED))
                        if armed:
                            raise RuntimeError('Estado armado inesperado')
                    elif kind=='ATTITUDE':
                        boot=msg.time_boot_ms
                    elif kind=='GPS_RAW_INT':
                        gps=msg.fix_type
                    elif kind=='SYS_STATUS' and None not in (boot, gps, armed):
                        if msg.voltage_battery in (0,65535) or msg.current_battery < 0:
                            continue
                        if start is None:
                            start=boot
                        elapsed=(boot-start)/1000
                        if rows and elapsed<=rows[-1][0]:
                            continue
                        rows.append([elapsed,msg.voltage_battery/1000,msg.current_battery/100,gps,armed])
                        if elapsed>=seconds:
                            break
                else:
                    raise RuntimeError('Telemetría incompleta o tiempo agotado')
            finally:
                link.close()
                proc.terminate()
                try:
                    proc.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    proc.kill()
        if (max(r[3] for r in rows)>=3)!=(scenario=='normal'):
            raise RuntimeError('El estado GPS observado no corresponde al escenario')
        return rows


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('binary',type=Path)
    parser.add_argument('scenario',choices=['normal','sin-gps'])
    parser.add_argument('output',type=Path)
    parser.add_argument('--seconds',type=int,default=30,choices=range(15,301),metavar='15..300')
    args=parser.parse_args()
    rows=capture(args.binary,args.scenario,args.seconds)
    with args.output.open('x',newline='',encoding='utf-8') as dest:
        writer=csv.writer(dest,lineterminator='\n')
        writer.writerow(HEADER)
        writer.writerows(rows)
    print(args.scenario,len(rows),rows[0],rows[-1])
