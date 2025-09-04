import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { ConflictException } from "@nestjs/common";
import { LabStaffDoctor } from "./schema/labstaff_doctor.schema";
import { CreateLabStaffDoctorDto, UpdateLabStaffDoctorDto } from "./dto/labstaff_doctor.dto";

@Injectable()
export class LabStaffDoctorService {
  constructor(
    @InjectModel(LabStaffDoctor.name) private doctorModel: Model<LabStaffDoctor>
  ) { }

  async findAllByLab(labId: string) {
    //console.log("Query labId:", labId, typeof labId);
    const objectId = new Types.ObjectId(labId);
    const docs = await this.doctorModel.find({ labId: objectId });
   // console.log("Found:", docs.length);
    return docs;
  }

  async create(labId: string, dto: CreateLabStaffDoctorDto) {
    const exists = await this.doctorModel.findOne({
      name: dto.name,
      phone: dto.phone,
      labId: new Types.ObjectId(labId),
    });
    if (exists) {
      throw new ConflictException(
        "Doctor with same name & phone already exists in this lab!"
      );
    }
    return this.doctorModel.create({ ...dto, labId: new Types.ObjectId(labId) });
  }

  async update(labId: string, id: string, dto: UpdateLabStaffDoctorDto) {
    return this.doctorModel.findOneAndUpdate(
      { _id: id, labId: new Types.ObjectId(labId) },  // <-- labId as ObjectId
      dto,
      { new: true }
    );
  }

  async remove(labId: string, id: string) {
    return this.doctorModel.findOneAndDelete(
      { _id: id, labId: new Types.ObjectId(labId) }  // <-- labId as ObjectId
    );
  }

}
