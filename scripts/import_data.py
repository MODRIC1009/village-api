import pandas as pd
import glob
import os

print("📖 Reading all files...")
files = sorted(glob.glob("dataset/*.xls") + glob.glob("dataset/*.ods"))

state_codes = {}
district_codes = {}
subdistrict_codes = {}

lines = []

# Country
lines.append("INSERT INTO \"Country\" (name, code, \"createdAt\") VALUES ('India', 'IN', NOW()) ON CONFLICT (code) DO NOTHING;")

state_lines = []
district_lines = []
subdistrict_lines = []
village_lines = []

s_id = 1
d_id = 1
sd_id = 1
v_id = 1

for file_path in files:
    filename = os.path.basename(file_path)
    try:
        if file_path.endswith('.ods'):
            df = pd.read_excel(file_path, engine='odf')
        else:
            df = pd.read_excel(file_path, engine='xlrd')

        plcn_col = next((c for c in df.columns if 'PLCN' in str(c).upper()), None)
        if not plcn_col:
            print(f"⚠️ Skipping {filename} - no PLCN column")
            continue

        df = df[pd.to_numeric(df[plcn_col], errors='coerce') > 0]
        df = df.dropna(subset=['Area Name'])
        if len(df) == 0:
            continue

        print(f"✅ {filename}: {len(df)} rows")

        for _, row in df.iterrows():
            try:
                def esc(v):
                    return str(v).strip().replace("'", "''").replace("\\", "")

                sc = str(int(float(row['MDDS STC'])))
                sn = esc(row['STATE NAME'])
                dc = str(int(float(row['MDDS DTC'])))
                dn = esc(row['DISTRICT NAME'])
                sdc = str(int(float(row['MDDS Sub_DT'])))
                sdn = esc(row['SUB-DISTRICT NAME'])
                vc = str(int(float(row[plcn_col])))
                vn = esc(row['Area Name'])

                if sc not in state_codes:
                    state_codes[sc] = s_id
                    state_lines.append(f"({s_id}, '{sn}', '{sc}', 1, NOW())")
                    s_id += 1

                if dc not in district_codes:
                    district_codes[dc] = d_id
                    district_lines.append(f"({d_id}, '{dn}', '{dc}', {state_codes[sc]}, NOW())")
                    d_id += 1

                if sdc not in subdistrict_codes:
                    subdistrict_codes[sdc] = sd_id
                    subdistrict_lines.append(f"({sd_id}, '{sdn}', '{sdc}', {district_codes[dc]}, NOW())")
                    sd_id += 1

                village_lines.append(f"({v_id}, '{vn}', '{vc}', {subdistrict_codes[sdc]}, NOW())")
                v_id += 1

            except:
                continue

    except Exception as e:
        print(f"❌ {filename}: {e}")

print(f"\n💾 Writing SQL...")

with open("import.sql", "w", encoding="utf-8") as f:
    # CRITICAL: Tell psql to continue on error
    f.write("\\set ON_ERROR_STOP off\n\n")

    # Country
    f.write("INSERT INTO \"Country\" (name, code, \"createdAt\") VALUES ('India', 'IN', NOW()) ON CONFLICT (code) DO NOTHING;\n\n")

    # States - all in one shot
    f.write(f"INSERT INTO \"State\" (id, name, code, \"countryId\", \"createdAt\") VALUES\n")
    f.write(",\n".join(state_lines))
    f.write("\nON CONFLICT (code) DO NOTHING;\n\n")

    # Districts - 500 per insert
    for i in range(0, len(district_lines), 500):
        chunk = district_lines[i:i+500]
        f.write("INSERT INTO \"District\" (id, name, code, \"stateId\", \"createdAt\") VALUES\n")
        f.write(",\n".join(chunk))
        f.write("\nON CONFLICT (code) DO NOTHING;\n\n")

    # SubDistricts - 500 per insert
    for i in range(0, len(subdistrict_lines), 500):
        chunk = subdistrict_lines[i:i+500]
        f.write("INSERT INTO \"SubDistrict\" (id, name, code, \"districtId\", \"createdAt\") VALUES\n")
        f.write(",\n".join(chunk))
        f.write("\nON CONFLICT (code) DO NOTHING;\n\n")

    # Villages - 500 per insert
    for i in range(0, len(village_lines), 500):
        chunk = village_lines[i:i+500]
        f.write("INSERT INTO \"Village\" (id, name, code, \"subDistrictId\", \"createdAt\") VALUES\n")
        f.write(",\n".join(chunk))
        f.write("\nON CONFLICT (code) DO NOTHING;\n\n")

    # Reset sequences so future inserts don't clash
    f.write(f"SELECT setval('\"Country_id_seq\"', 10);\n")
    f.write(f"SELECT setval('\"State_id_seq\"', {s_id + 10});\n")
    f.write(f"SELECT setval('\"District_id_seq\"', {d_id + 10});\n")
    f.write(f"SELECT setval('\"SubDistrict_id_seq\"', {sd_id + 10});\n")
    f.write(f"SELECT setval('\"Village_id_seq\"', {v_id + 10});\n")

print(f"\n🎉 Done!")
print(f"   States:       {len(state_lines)}")
print(f"   Districts:    {len(district_lines)}")
print(f"   SubDistricts: {len(subdistrict_lines)}")
print(f"   Villages:     {len(village_lines)}")